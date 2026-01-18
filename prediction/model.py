# from keras.models import load_model
# import numpy as np
# import joblib


# def reshape_data(seq_data, zone: str, type: str):
#     path = f'./scaling_file/{zone}.pkl'

#     with open(path, 'rb') as file:
#         scaler = joblib.load(file)

#     # seq data will be the json file having 288 values.
#     data_array = np.array(seq_data)
#     data_array_2d = data_array.reshape(-1, 1)
#     scaled_data = scaler.transform(data_array_2d)
#     reshape_scaled_data = scaled_data.reshape(1, 96, 1 if type == 'hourAhead' else 3)
#    # our expecting shape would be 1,96,3 i.e. no.of sample is 1, 96 blocks ti
#     return reshape_scaled_data, scaler


# def model_predict(model, X, scaler):
#     predictions = model.predict(X)
#     # Reshape predictions to match the original shape
#     y_pred_inv = scaler.inverse_transform(predictions)
#     transformed_data = y_pred_inv[0]
#     return transformed_data


# def run_model(data: list, type: str, zone: str):
#     print(type, zone)

#     path = f'./prediction_models/{zone}{type[0].upper() + type[1:]}.h5'

#     model = load_model(path)
#     X, scaler = reshape_data(data, zone, type)
#     pred_values = model_predict(model, X, scaler)
#     return pred_values


from darts.models import NBEATSModel
from darts import TimeSeries
import pandas as pd
import numpy as np  
import joblib
import os
import torch

torch.serialization.add_safe_globals([NBEATSModel])


def run_model(data: list, type: str, zone: str):
    # print(zone, type)
    # print(data)
    loaded_model = NBEATSModel.load(f'./prediction_models/{zone.upper()}{type[0].upper() + type[1:]}')
    loaded_model.to_cpu()

    scalar = joblib.load(f'./scaling_file/{zone.upper()}{type[0].upper() + type[1:]}.pkl')

    df = pd.DataFrame(data)
    # print(df, "df  before")
    df['timestamp'] = pd.to_datetime(df['timestamp'],format='ISO8601', utc=True)
    df['timestamp'] = df['timestamp'].dt.tz_localize(None)
    df['timestamp'] = df['timestamp'].dt.round('15min')
    # print(df, "df")
    series_future_target=TimeSeries.from_dataframe(df, time_col='timestamp', value_cols="load", freq="15T").astype(np.float32)
    scaled_values = scalar.transform(series_future_target)
    output_size = 12 if type == 'hourAhead' else 96
    prediction = loaded_model.predict(output_size,series=scaled_values)
    prediction_scaled_series = scalar.inverse_transform(prediction)
    prediction_df = prediction_scaled_series.pd_dataframe()
    print(prediction_df)    
    # print(loaded_model.input_chunk_length)
    # print(loaded_model.output_chunk_length)
    return prediction_df['load']

def run_mtlf_model(data: list, type: str, zone: str):
    loaded_model = NBEATSModel.load(f'./prediction_models/{zone.upper()}MidTerm{type}')
    loaded_model.to_cpu()

    scalar = joblib.load(f'./scaling_file/{zone.upper()}MidTerm{type}.pkl')

    df = pd.DataFrame(data)
    print(df)
    df['timestamp'] = pd.to_datetime(df['timestamp'],format='ISO8601', utc=True)
    df['timestamp'] = df['timestamp'].dt.tz_localize(None)

    series_future_target=TimeSeries.from_dataframe(df, time_col='timestamp', value_cols="load").astype(np.float32)
    scaled_values = scalar.transform(series_future_target)

    output_size = 168
    prediction = loaded_model.predict(output_size,series=scaled_values)

    prediction_scaled_series = scalar.inverse_transform(prediction)
    prediction_df = prediction_scaled_series.pd_dataframe()
    
    # ========== Interpolating ==========
    # Ensure datetime
    if not prediction_df.index.inferred_type == 'datetime64':
        prediction_df['timestamp'] = pd.to_datetime(prediction_df['timestamp'])
        prediction_df.set_index('timestamp', inplace=True)

    # Extract start and end timestamps
    start_time = prediction_df.index.min()
    end_time = prediction_df.index.max()

    # print("Start time:", start_time)
    # print("End time:", end_time)

    # Create a new 15-minute interval index
    new_index = pd.date_range(start=start_time, end=end_time, freq='15T')

    # Reindex and interpolate
    prediction_15min_df = prediction_df.reindex(new_index)
    prediction_15min_df = prediction_15min_df.interpolate(method='quadratic')

    # Reset index if needed
    prediction_15min_df = prediction_15min_df.rename_axis('timestamp').reset_index()
    
     # ========== Logging ==========
    # Save only timestamp and load columns
    input_log_file = './input_log.csv'
    prediction_log_file = './prediction_log.csv'

    # Save input data
    df[['timestamp', 'load']].to_csv(input_log_file, mode='a', header=not os.path.exists(input_log_file), index=False)

    # Save prediction data
    prediction_15min_df[['timestamp', 'load']].to_csv(prediction_log_file, mode='a', header=not os.path.exists(prediction_log_file), index=False)


    return prediction_15min_df['load']
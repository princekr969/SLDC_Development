# from nis import cat
from flask import Flask, request, jsonify
from model import run_model, run_mtlf_model

app = Flask(__name__)


@app.route('/', methods=['GET'])
def handle_get():
    return 'Hello, World!'


@app.route('/model', methods=['POST'])
def handle_post():
    try:
        body = request.get_json()

        output = run_model(body['data'], body['type'], body['zone_name'])

        res = output.tolist()

        #
        # body
        # {
        #     zone_name: 'TPSODL',
        #     type: 'morning'
        #     data: input // array
        # }
        #

        response = {
            'status': 'success',
            'data': res
        }

        return jsonify(response), 200

    except Exception as e:
        print(f'Error occured: {e}')

        response = {
            'status': 'error'
        }

        return jsonify(response), 500

@app.route('/mtlf_model', methods=['POST'])
def handle_post_mtlf():
    try:
        body = request.get_json()

        output = run_mtlf_model(body['data'], body['type'], body['zone_name'])

        res = output.tolist()

        #
        # body
        # {
        #     zone_name: 'TPSODL',
        #     type: 'morning'
        #     data: input // arāray
        # }
        #

        response = {
            'status': 'success',
            'data': res
        }

        return jsonify(response), 200

    except Exception as e:
        print(f'Error occured: {e}')

        response = {
            'status': 'error'
        }

        return jsonify(response), 500



# /v2/model/weather
# /v2/model/electricty

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8501, debug=True)

import {
  boolean,
  date,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { InferInsertModel, InferSelectModel } from 'drizzle-orm';

const user = pgTable('person', {
  id: serial('id').primaryKey(),
  email: text('email').unique().notNull(),
  password: text('password').notNull(),
  first_name: text('first_name').notNull(),
  last_name: text('last_name'),
  is_active: boolean('is_active').notNull().default(true),
  is_staff: boolean('is_staff').notNull().default(true),
  is_supervisor: boolean('is_supervisor').notNull().default(false),
  zone_id: integer('zone_id').references(() => zone.id),
  last_login: timestamp('last_login'),
  date_joined: date('date_joined').notNull().default('now()'),
});

type User = InferSelectModel<typeof user>;
type NewUser = InferInsertModel<typeof user>;

const admin = pgTable('admin', {
  id: integer('id')
    .references(() => user.id)
    .primaryKey(),
});

type Admin = InferSelectModel<typeof admin>;
type NewAdmin = InferInsertModel<typeof admin>;

const zone = pgTable('zone', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
});

type Zone = InferSelectModel<typeof zone>;
type NewZone = InferInsertModel<typeof zone>;

const load = pgTable('load', {
  id: serial('id').primaryKey(),
  time: timestamp('time').notNull().defaultNow(),
  zone_id: integer('zone_id').references(() => zone.id),
  load: real('load').default(0),
});

type Load = InferSelectModel<typeof load>;
type NewLoad = InferInsertModel<typeof load>;

const forecast = pgTable('forecast', {
  id: serial('id').primaryKey(),
  time: timestamp('time').notNull().defaultNow(),
  zone_id: integer('zone_id').references(() => zone.id),
  load: real('load').default(0),
  prediction_time: timestamp('prediction_time').notNull().defaultNow(),
  prediction_type: text('prediction_type'),
});

type Forecast = InferSelectModel<typeof forecast>;
type NewForecast = InferInsertModel<typeof forecast>;

const loadMinute = pgTable('load_minute', {
  id: serial('id').primaryKey(),
  time: timestamp('time').notNull().defaultNow(),
  zone_id: integer('zone_id').references(() => zone.id),
  load: real('load').default(0),
});

type LoadMinute = InferSelectModel<typeof loadMinute>;
type NewLoadMinute = InferInsertModel<typeof loadMinute>;

const district = pgTable('district', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: text('name').notNull().unique(),
  zone_id: integer('zone_id').references(() => zone.id),
  longitude: real('longitude').notNull(),
  latitude: real('latitude').notNull(),
});

type District = InferSelectModel<typeof district>;
type NewDistrict = InferInsertModel<typeof district>;

const weatherActual = pgTable('weather_actual', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  district_id: integer('district_id').references(() => district.id),
  time: timestamp('time').notNull().defaultNow(),
  temperature: real('temperature').notNull(),
  humidity: real('humidity').notNull(),
  rain: real('rain').notNull(),
  windSpeed: real('wind_speed').notNull(),
  windDirection: real('wind_direction').notNull(),
  precipitation: real('precipitation'),
  surfacePressure: real('surface_pressure')
});

type WeatherActual = InferSelectModel<typeof weatherActual>;
type NewWeatherActual = InferInsertModel<typeof weatherActual>;

const weatherForecast = pgTable('weather_forecast', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  district_id: integer('district_id').references(() => district.id),
  time: timestamp('time').notNull().defaultNow(),
  predictionTime: timestamp('prediction_time').notNull().defaultNow(),
  predictionType: text('prediction_type'),
  temperature: real('temperature').notNull(),
  humidity: real('humidity').notNull(),
  rain: real('rain').notNull(),
  windSpeed: real('wind_speed').notNull(),
  windDirection: real('wind_direction').notNull(),
  precipitation: real('precipitation'),
  surfacePressure: real('surface_pressure')
});

type WeatherForecast = InferSelectModel<typeof weatherForecast>;
type NewWeatherForecast = InferInsertModel<typeof weatherForecast>;

const scadaWeather = pgTable('scada_weather', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  district_id: integer('district_id').references(() => district.id),
  time: timestamp('time').notNull().defaultNow(),
  temperature: real('temperature').notNull(),
  humidity: real('humidity').notNull(),
  rain: real('rain').notNull(),
  windSpeed: real('wind_speed').notNull(),
  windDirection: real('wind_direction').notNull(),
  precipitation: real('precipitation').notNull(),
  surfacePressure: real('surface_pressure').notNull()
});

type ScadaWeather = InferSelectModel<typeof scadaWeather>;
type NewScadaWeather = InferInsertModel<typeof scadaWeather>;

const scadaWeatherMinute = pgTable('scada_weather_minute', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  district_id: integer('district_id').references(() => district.id),
  time: timestamp('time').notNull().defaultNow(),
  temperature: real('temperature').notNull(),
  humidity: real('humidity').notNull(),
  rain: real('rain').notNull(),
  windSpeed: real('wind_speed').notNull(),
  windDirection: real('wind_direction').notNull(),
  precipitation: real('precipitation').notNull(),
  surfacePressure: real('surface_pressure').notNull()
});

type ScadaWeatherMinute = InferSelectModel<typeof scadaWeatherMinute>;
type NewScadaWeatherMinute = InferInsertModel<typeof scadaWeatherMinute>;

export {
  user,
  admin,
  zone,
  load,
  forecast,
  loadMinute,
  district,
  weatherActual,
  weatherForecast,
  scadaWeather,
  scadaWeatherMinute,
};

export type {
  User,
  NewUser,
  Admin,
  NewAdmin,
  Zone,
  NewZone,
  Load,
  NewLoad,
  Forecast,
  NewForecast,
  LoadMinute,
  NewLoadMinute,
  District,
  NewDistrict,
  WeatherActual,
  NewWeatherActual,
  WeatherForecast,
  NewWeatherForecast,
  ScadaWeather,
  NewScadaWeather,
  ScadaWeatherMinute,
  NewScadaWeatherMinute,
};

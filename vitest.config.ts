import {defineConfig} from 'vitest/config';export default defineConfig({test:{include:['tests/*.test.{js,ts}','experiments/rq-x01/creative/*.test.js'],testTimeout:60000}});

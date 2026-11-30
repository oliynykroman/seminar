import { readConfig } from './config.js';
import { openDatabase } from './db/index.js';

const database = openDatabase(readConfig().databasePath);
database.sqlite.close();
console.log('Database migrations applied.');

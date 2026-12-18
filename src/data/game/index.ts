import animals from './animals.json';
import technology from './technology.json';
import food from './food.json';
import transport from './transport.json';
import careers from './careers.json';
import geography from './geography.json';
import { assertDataset } from '../validation/validate.ts';
import type { Dataset } from '../schema/types.ts';

export const gameDatasets: Dataset[] = [animals, technology, food, transport, careers, geography].map(data => { assertDataset(data); return data; });

import * as T from 'three';
import { cabins } from '../../data/rides';
import { part } from '../play/landmarks';

// The studio builds a seated pose with hands on the wheel for each guest.
export function addSeatedDriver(body: T.Group, index: number, paint: T.Material) {
  const driver = part(`driver-${cabins[index]}`, paint);
  driver.scale.setScalar(.01);
  driver.rotation.y = Math.PI;
  body.add(driver);
  return driver;
}

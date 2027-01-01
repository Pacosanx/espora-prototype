 
import {micelioRate} from '/espora-prototype/mapa-nodos/micelio-rate.js';
export const AGAR_RADIUS=4.3;
export const plateDiameterMm=()=>micelioRate(window.esporaFields||{},window.esporaAmbient||{}).plate.diameterMm||90;
export const worldPerMm=()=>AGAR_RADIUS/(plateDiameterMm()/2);

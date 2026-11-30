import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const loader=new GLTFLoader();export const loadModel=(url:string)=>loader.loadAsync(url);

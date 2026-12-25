import {initializeApp,getFirestore} from './lib.min.js'
import config from './config.js'
export const app=initializeApp(config),db=getFirestore(app)
export {getDoc,doc} from './lib.min.js'

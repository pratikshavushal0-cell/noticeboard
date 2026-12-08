import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyAqmcqDimiG3EfaJujLIlBQF1gRivrhGPw',
  authDomain: 'noticeboard-b5dbf.firebaseapp.com',
  projectId: 'noticeboard-b5dbf',
  storageBucket: 'noticeboard-b5dbf.firebasestorage.app',
  messagingSenderId: '282500769716',
  appId: '1:282500769716:web:e25984b654147f926474e1',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({
  login_hint: 'pratikshacsit083@academiacollege.edu.np',
  prompt: 'select_account',
})

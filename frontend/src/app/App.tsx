import {AuthProvider} from '../context/AuthContext';
import {AppRouter} from './router';
export function App(){return <AuthProvider><AppRouter/></AuthProvider>;}

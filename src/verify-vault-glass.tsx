import React from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import CeyoSettings from './pages/ceyo/CeyoSettings';
import './index.css';
import './styles/app.css';
const node=document.getElementById('root');
if(node) createRoot(node).render(<QueryClientProvider client={new QueryClient()}><BrowserRouter><CeyoSettings/></BrowserRouter></QueryClientProvider>);

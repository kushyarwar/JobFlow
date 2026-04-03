import React from 'react';
import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { JobHistory } from './pages/JobHistory';
import { JobDetails } from './pages/JobDetails';
import { SubmitJob } from './pages/SubmitJob';
import { Workers } from './pages/Workers';
import { QueueMetrics } from './pages/QueueMetrics';
import { SystemLogs } from './pages/SystemLogs';
import { Settings } from './pages/Settings';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'history', Component: JobHistory },
      { path: 'job/:id', Component: JobDetails },
      { path: 'submit', Component: SubmitJob },
      { path: 'workers', Component: Workers },
      { path: 'metrics', Component: QueueMetrics },
      { path: 'logs', Component: SystemLogs },
      { path: 'settings', Component: Settings }
    ]
  }
]);

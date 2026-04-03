Improve and expand the existing dark SaaS dashboard design for a platform called **JobFlow – Distributed Job Processing Platform**.

The UI should look like a professional developer infrastructure tool similar to Stripe Dashboard, Datadog, Vercel, or Supabase. The platform manages background jobs processed by distributed worker nodes.

Design style:

* modern developer SaaS UI
* dark mode
* minimalistic
* glassmorphism cards
* rounded corners
* clean charts and tables
* Inter or Geist font

Color system:

* dark navy background
* blue/purple primary accent
* green for success
* yellow/orange for queued or warning
* red for failed jobs

Layout structure:

Left Sidebar Navigation

* Dashboard
* Submit Job
* Job History
* Workers
* Queue Metrics
* System Logs
* Settings

Top Navigation Bar

* search jobs, workers, logs
* notifications icon
* user profile
* system refresh button

Dashboard Page
Add system overview cards:

* Total Jobs
* Queued Jobs
* Processing Jobs
* Completed Jobs
* Failed Jobs
* Active Workers
* Average Processing Time

Charts section:

* "Jobs Processed (24h)" line chart showing throughput
* "Queue Length Over Time" graph
* "Worker Utilization" horizontal bar chart for worker nodes
* "Average Job Processing Time" chart

Worker Utilization Panel:
Show worker nodes such as:

Node 1 – CPU usage and job count
Node 2 – CPU usage and job count
Node 3 – CPU usage and job count

Add worker status indicators:

* active
* idle
* offline

Job History Page
Create a large table with columns:

Job ID
Job Type
Status (queued, processing, completed, failed)
Worker Assigned
Created Time
Processing Duration
Retry Attempts
Actions (view details)

Use colored status badges:

* yellow for queued
* blue for processing
* green for completed
* red for failed

Job Details Page
Design a detailed job inspection page including:

* job metadata
* execution timeline
* job logs
* retry attempts
* worker assigned
* progress bar
* download result button

Submit Job Page
Design a job submission form including:

* job type dropdown
* file upload field
* parameters JSON input
* priority selector
* submit job button

Workers Page
Display worker nodes as cards with:

Worker ID
Status (active / idle / offline)
CPU usage
Memory usage
Jobs processed
Last heartbeat

Queue Metrics Page
Include monitoring graphs:

* queue size
* jobs processed per minute
* job failure rate
* average job latency

System Logs Page
Display streaming logs in a terminal-style panel with timestamps showing worker activity and job events.

The design should feel like a real cloud infrastructure monitoring tool used by backend engineers.

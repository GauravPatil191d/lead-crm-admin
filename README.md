# [ITR Lead Management](https://lead-crm-admin-nu.vercel.app/login)

## Acknowledgement

Thank you to the **Ideamagix team** for the opportunity to complete this assessment and demonstrate my full-stack development skills.

I had approximately **three hours** to implement the project alongside my regular work schedule. I used AI-assisted development to accelerate implementation and prioritized the core requirements within that time frame.

Thank you for reviewing my submission. I look forward to your feedback.

## Project Overview

**ITR Lead Management** is a full-stack application for managing customer leads, assigning them to support agents, organizing them with tags, and tracking user activity.

The application supports three roles: Super Admin, Sub-Admin, and Support Agent. Each role has access to different workflows, from user management to handling assigned leads.

## Live Application

[Open ITR Lead Management](https://lead-crm-admin-nu.vercel.app/login)

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Axios |
| Backend | Node.js, Express.js, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Deployment | Vercel |

## Core Modules

- **Authentication:** JWT-based login and role-based access.
- **User management:** Manage Sub-Admins and Support Agents.
- **Lead management:** Create and update leads, manage notes and tags, and assign leads to agents.
- **Excel export:** Export lead data for offline review.
- **Activity logs:** Review user activity as a Super Admin.

## Backend Architecture

The backend separates request handling, business logic, and database access into modules:

```text
Router → Middleware → Controller → Service → Repository → Model
```

---

**Author:** Gaurav Patil  
Developed for the Ideamagix technical assessment.

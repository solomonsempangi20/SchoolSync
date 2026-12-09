# SchoolSync architecture

## System overview

SchoolSync uses a shared TypeScript monorepo. The React application communicates with an Express REST API and Socket.io server. PostgreSQL stores users, schools, classes, timetable constraints, meetings, and messages.

## Core domains

### Timetable

An administrator provides teachers, rooms, subjects, classes, and time preferences. The scheduling service assigns sessions using a constraint-based backtracking algorithm.

Initial constraints:

- A teacher can not occupy two slots at once
- A room can not host two classes at once
- A class can not have overlapping subjects
- Fixed sessions must remain unchanged

The timetable can later be exported in iCalendar (`.ics`) format.

### Communication

Socket.io provides real-time chat. REST endpoints handle history, conversation management, and announcements. The web application caches recent conversations locally for offline resilience.

### Roles

- Administrator
- Teacher
- Parent
- Student

## MVP architecture

```text
Browser / Mobile web
  -> React + TanStack Query
  -> Express REST API
  -> PostgreSQL
  -> Socket.io chat server
```

## Security targets

- Password hashing with Argon2 or bcrypt
- JWT access and refresh tokens
- Role-based authorization
- Input validation with Zod
- Rate limiting and security headers
- TLS in production

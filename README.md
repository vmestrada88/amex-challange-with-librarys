# Event Management System

This project is a Node.js application using Fastify for an Event Management System. It interacts with external APIs to manage events and users.

## Tech Stack

- **Node.js**: JavaScript runtime environment.
- **Fastify**: Fast and low overhead web framework.
- **Axios**: Promise-based HTTP client for making requests to external APIs.
- **Opossum**: Circuit breaker to improve resilience against failing external services.
- **Joi**: Schema description language and data validator for JavaScript.
- **Dotenv**: Module to load environment variables from a `.env` file.
- **Nodemon**: Utility that monitors for any changes in your source and automatically restarts your server.
- **ESLint**: Pluggable and configurable linter tool for identifying and reporting on patterns in JavaScript.
- **Prettier**: Opinionated code formatter.

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   ```
2. Navigate to the project directory:
   ```bash
   cd amex-challange-with-librarys
   ```
3. Install the dependencies:
   ```bash
   npm install
   ```

### Configuration

Create a `.env` file in the root of the project and add the following environment variable:

```
EXTERNAL_EVENT_API=http://event.com/addEvent
```

### Running the Application

- To run the application in development mode (with auto-reloading):
  ```bash
  npm run dev
  ```
- To run the application in production mode:
  ```bash
  npm start
  ```

The application will be available at `http://localhost:3000`.

## API Endpoints

- `GET /getUsers`: Returns a list of users.
- `GET /getEvents`: Returns a list of events.
- `GET /getEventsByUserId/:id`: Returns events for a specific user.
- `POST /addEvent`: Adds a new event.

### Example `POST /addEvent` payload:

```json
{
  "name": "New Event",
  "userId": "1"
}
```

## Linting

- To check for linting errors:
  ```bash
  npm run lint
  ```
- To automatically fix linting errors:
  ```bash
  npm run lint:fix
  ```

## Project Structure

```
.
├── mock-server/      # Mock server for external services
├── services/         # Main application logic
├── utils/            # Utility functions
├── .env              # Environment variables
├── .eslintrc.json    # ESLint configuration
├── .gitignore        # Git ignore file
├── .prettierrc       # Prettier configuration
├── package.json      # Project dependencies and scripts
└── README.md         # This file
```

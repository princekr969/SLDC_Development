# APIs

## Authentication
JWT is used for authentication.

- **POST /auth/login**
    - Request: 
        - Body:
            ```json
            {
                "email": "string",
                "password": "string"
            }
            ```
    - Response:
        - 200: 
            - Body: `token`
        - 401:
          - Body: "Invalid password"
        - 404:
          - Body: "User not found"

- **POST /auth/refresh**
  - Request:
    - Headers
      - Authorization: "jwt `token`"
  - Response:
    - 200
      - Body: `token`
    - 401:
      - Body: "Invalid token"

- **GET /auth/verify**
  - Query Paramteres:
      - `token`: "The JWT token to be verified"
  - Response:
    - 200
      - Body: "Token is valid"
    - 401:
      - Body: "Token is invalid or expired"

## Admin

- **POST /admin/createUser**
   - Request: 
        - Body:
            ```json
            {
                "username": "string",
                "password": "string",
                "email": "string"
            } 
            ```
    - Response:
        - 200: 
            - Body: "User created successfully"
        - 401:
          - Body: "Invalid input data"
         
- **POST /admin/deleteUser**
   - Request: 
        - Body:
            ```json
            {
                "username": "string",
            } 
            ```
    - Response:
        - 200: 
            - Body: "User deleted successfully"
        - 404:
          - Body: "User not found"

         
- **POST /admin/editUser**
   - Request: 
        - Body:
            ```json
            {
                "username": "string",
                "email": "string"
                //other fields
            } 
            ```
    - Response:
        - 200: 
            - Body: "User updated successfully"
        - 400:
          - Body: "Invalid input data"
        - 404:
          - Body: "User not found"

- **POST /admin/allUser**
   - Request: 
        - Body:
            ```json
          [
             {
                "userId": "string",
                "username": "string",
                "email": "string"
             },
             {
                "userId": "string",
                "username": "string",
                "email": "string"
             }
           ]
            ```
    - Response:
        - 200: 
            - Body: `Users`
        - 500:
          - Body: "Server error"

- **POST /admin/changePassword**
   - Request: 
        - Body:
            ```json
            {
                "userId": "string",
                "newPassword": "string"
            } 
            ```
    - Response:
        - 200: 
            - Body: "Password changed successfully"
        - 400:
          - Body: "Invalid input data"
        - 404:
          - Body: "User not found"

## Data

- **GET /data/load**
  - Query Paramteres:
      - `zone`: "The zone for which data is to be retrieved"
  - Response:
    - 200
      - Body: "Data retrieved successfully"
            ```json
            {
                 "data": {
                   "zone": "string",
                   "load": "number",
                   "timestamp": "string"
                 }
            }
            ```
    - 400:
      - Body: "Invalid input data"

- **GET /data/loadLatest**
  - Query Paramteres:
      - `zone`: "The zone for which data is to be retrieved"
  - Response:
    - 200
      - Body: "Latest data retrieved successfully"
            ```json
            {
                 "data": {
                   "zone": "string",
                   "load": "number",
                   "timestamp": "string"
                 }
            }
            ```
    - 400:
      - Body: "Invalid input data"

- **GET /data/loadLatest/allZones**
  - Response:
    - 200
      - Body: "Latest data for all zones retrieved successfully"
            ```json
        [
            {
                 "data": {
                   "zone": "string",
                   "load": "number",
                   "timestamp": "string"
                 }
            },
            {
                 "data": {
                   "zone": "string",
                   "load": "number",
                   "timestamp": "string"
                 }
            }
        ]
            ```
    - 500:
      - Body: "Server error"

- **GET /data/forecast/dayAhead**
  - Query Paramteres:
      - `zone`: "The zone for which data is to be retrieved"
  - Response:
    - 200
      - Body: "Day-ahead forecast retrieved successfully"
            ```json
            {
                 "data": {
                   "zone": "string",
                   "forecast": "number",
                   "timestamp": "string"
                 }
            }
            ```
    - 400:
      - Body: "Invalid input data"

## Zones
- **GET /data/loadLatest/allZones**
  - Response:
    - 200
      - Body: "zones retrieved successfully"
            ```json
            {
                 "zones": [
                   "id": "string",
                   "name": "string",
                 },
                 {
                   "id": "string",
                   "name": "number",
                 }
              ]
            }
            ```
    - 500:
      - Body: "Server error"

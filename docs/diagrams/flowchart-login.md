# Flowchart — Login

```mermaid
flowchart TD
    A([Start]) --> B["User opens /login"]
    B --> C{"Already logged in?"}
    C -- Yes --> R["Redirect to role dashboard<br/>/admin, /landlord or /tenant"]
    C -- No --> D["Show login form<br/>with demo credentials"]
    D --> E["User enters email and password"]
    E --> F["Find user by email<br/>(parameterised SQL)"]
    F --> G{"User found AND<br/>bcrypt password matches?"}
    G -- No --> H["Show 'Invalid email or password'<br/>(same message for both cases)"]
    H --> D
    G -- Yes --> I["Regenerate session id<br/>(prevents session fixation)"]
    I --> J["Store user id in session<br/>httpOnly + sameSite cookie"]
    J --> K["Flash 'Welcome back'"]
    K --> R
    R --> Z([End])
```

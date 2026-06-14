# PawDaily Web

[![Ask DeepWiki](https://devin.ai/assets/askdeepwiki.png)](https://deepwiki.com/So10-k/pawdaily-web/tree/main)

PawDaily is a collaborative dog care application that keeps your entire household in sync. This repository contains the source code for the web version, which complements the [PawDaily iOS app](https://apps.apple.com/us/app/pawdaily/id6759525152). It allows families to log every walk, meal, and medication, providing a centralized, beautiful place to manage their dog's day.

## Features

PawDaily is structured around a role-based system to provide the right level of access and functionality for every user in the "pack".

### For All Members
-   **Quick Logging:** Effortlessly log activities like walks, meals, meds, and more in just a few taps.
-   **Shared Timeline:** A real-time timeline shows who did what and when, ensuring everyone in the household is up-to-date.
-   **Multi-Dog Support:** Manage and filter logs for multiple dogs within the same family.

### For Family Managers
-   **Family Management:** Easily invite or remove members, manage user roles, and customize the family's settings.
-   **Dog & Activity Customization:** Add new dogs and create custom activity types with specific fields (text, number, toggle, etc.) to perfectly match your care routine.
-   **Comprehensive Analytics:** A dedicated analytics dashboard provides a full picture of your dog's care with charts and breakdowns by activity, member, day of the week, and more.
-   **Sitter Access:** Generate secure, time-limited "magic links" that give dog sitters temporary, browser-based access for logging activities without needing to install the app or create an account.

### AI-Powered Insights
-   **AI Synthesis:** Generates a summary of your recent logs, highlighting patterns, offering gentle concerns, and providing a unique tip to improve your routine.
-   **Dog Diagnoser:** An interactive, AI-driven symptom checker that asks a series of questions to provide guidance on potential causes and urgency for veterinary care.
-   **Health Hub:** Track long-term health data, including weight history charts, vaccination schedules, and medication logs.

### Admin Console
-   **Super-User Control:** A powerful, restricted console for support staff to manage families and users across the entire platform, including viewing detailed family data, managing subscriptions, and broadcasting system-wide messages.

## Tech Stack

-   **Framework:** [Next.js](https://nextjs.org/)
-   **Language:** [TypeScript](https://www.typescriptlang.org/)
-   **Styling:** [Tailwind CSS](https://tailwindcss.com/)
-   **UI & Animation:** [React](https://react.dev/), [Framer Motion](https://www.framer.com/motion/)
-   **Data Visualization:** [Recharts](https://recharts.org/)
-   **Backend & Database:** [Firebase](https://firebase.google.com/) (Authentication, Firestore, Cloud Functions)

## Project Structure

The codebase is organized to separate concerns between routing, components, and core logic.

```
/src
├── app/          # Next.js App Router: pages and layouts
│   ├── (marketing)/ # Public-facing pages like the homepage and login
│   ├── app/         # Authenticated application core (dashboard, analytics, etc.)
│   └── sitter/      # The unique UI for sitter "magic links"
├── components/   # Reusable React components
│   ├── ui.tsx     # Base UI elements (Button, GlassCard, etc.)
│   ├── brand.tsx  # Logo and Mascot components
│   └── ...        # Feature-specific components (QuickLog, AppScreen)
└── lib/          # Core application logic and utilities
    ├── firebase.ts    # Firebase SDK initialization
    ├── auth-context.tsx # Global authentication state provider
    ├── db.ts          # Firestore data subscription and mutation functions
    ├── ai.ts          # AI-powered features (Diagnoser, Insights)
    ├── sitter.ts      # Logic for creating and redeeming sitter codes
    └── types.ts       # TypeScript type definitions for data models
```

## Getting Started

While you can explore the codebase freely, running the application locally with full functionality requires a corresponding Firebase project setup. The existing code is configured to connect to the official PawDaily Firebase backend, which includes specific security rules, Cloud Functions, and API keys.

To run the frontend for local exploration:

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/so10-k/pawdaily-web.git
    cd pawdaily-web
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the development server:**
    ```bash
    npm run dev
    ```

The application will be available at `http://localhost:3000`. You can navigate the UI, but authentication and data-fetching will require a valid Firebase configuration.
hii so you cant really run it yourself but you can see the code ... this is the website edition of my app, https://apps.apple.com/us/app/pawdaily/id6759525152

feel free to test it out!!

import { RouterProvider, createRouter, createRoute, createRootRoute, Outlet } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ConnexionPage from "./pages/connexion";
import RobotPage from "./pages/robot";
import { Toaster } from "sonner";
import { useGamepad } from "./hooks/use-gamepad";

const queryClient = new QueryClient();

const rootRoute = createRootRoute({
  component: () => {
    useGamepad();
    return (
      <>
        <Outlet />
        <Toaster richColors />
      </>
    );
  },
});

const connexionRoute = createRoute({ getParentRoute: () => rootRoute, path: "/connexion", component: ConnexionPage });
const robotRoute = createRoute({ getParentRoute: () => rootRoute, path: "/robot", component: RobotPage });
const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: ConnexionPage });

const routeTree = rootRoute.addChildren([indexRoute, connexionRoute, robotRoute]);
const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register { router: typeof router }
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminKeyProvider } from "@/contexts/AdminKeyContext";
import { RoleProvider, useRole } from "@/contexts/RoleContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { BusinessProvider } from "@/contexts/BusinessContext";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import RegisterBusiness from "@/pages/register-business";
import RegisterCustomer from "@/pages/register-customer";
import Pricing from "@/pages/pricing";
import PaymentSuccess from "@/pages/payment-success";
import Dashboard from "@/pages/dashboard";
import Inventory from "@/pages/inventory";
import Orders from "@/pages/orders";
import PlaceOrder from "@/pages/place-order";
import SetupBusiness from "@/pages/setup-business";
import MyOrders from "@/pages/my-orders";
import CustomerHome from "@/pages/customer-home";
import type { ComponentType } from "react";

const queryClient = new QueryClient();

function CustomerRoute({ component: Component }: { component: ComponentType }) {
  const { role } = useRole();
  if (!role) return <Redirect to="/login/customer" />;
  if (role === "business") return <Redirect to="/dashboard" />;
  return <Component />;
}

function BusinessRoute({ component: Component }: { component: ComponentType }) {
  const { role } = useRole();
  if (!role) return <Redirect to="/login/business" />;
  if (role === "customer") return <Redirect to="/customer" />;
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login/:role" component={Login} />
      <Route path="/register/business" component={RegisterBusiness} />
      <Route path="/register/customer" component={RegisterCustomer} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/payment/success" component={PaymentSuccess} />
      <Route path="/customer">
        <CustomerRoute component={CustomerHome} />
      </Route>
      <Route path="/place-order">
        <CustomerRoute component={PlaceOrder} />
      </Route>
      <Route path="/my-orders">
        <CustomerRoute component={MyOrders} />
      </Route>
      <Route path="/dashboard">
        <BusinessRoute component={Dashboard} />
      </Route>
      <Route path="/inventory">
        <BusinessRoute component={Inventory} />
      </Route>
      <Route path="/orders">
        <BusinessRoute component={Orders} />
      </Route>
      <Route path="/setup-business">
        <BusinessRoute component={SetupBusiness} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BusinessProvider>
          <AuthProvider>
            <RoleProvider>
              <AdminKeyProvider>
                <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "") }>
                  <AppLayout>
                    <Router />
                  </AppLayout>
                </WouterRouter>
                <Toaster />
              </AdminKeyProvider>
            </RoleProvider>
          </AuthProvider>
        </BusinessProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

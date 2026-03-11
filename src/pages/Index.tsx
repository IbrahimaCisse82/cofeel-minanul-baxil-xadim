import { useAuth } from "@/hooks/useAuth";
import LoginPage from "@/components/LoginPage";
import CofeelApp from "@/components/CofeelAppTS";

const Index = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#06080F" }}>
        <div style={{ color: "#E8B95A", fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 700 }}>Cofeel</div>
      </div>
    );
  }

  if (!user) return <LoginPage />;
  return <CofeelApp />;
};

export default Index;

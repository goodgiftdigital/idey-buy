import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Briefcase, Megaphone } from "lucide-react";
import logo from "@/assets/logo.jpg";
import SEO from "@/components/SEO";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [userType, setUserType] = useState<"business" | "promoter">("business");
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) throw error;
        toast({ title: "Welcome back! 🎉" });
        navigate("/home");
      } else {
        if (!username.trim()) {
          toast({ title: "Username required", variant: "destructive" });
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, username, userType);
        if (error) throw error;
        toast({ title: "Account created! 🎉", description: "You got 5 free credits. Check your email to confirm." });
        navigate("/home");
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title={`Sign In or Sign Up – I Dey Buy WhatsApp`} description={`Create an account or log in to buy and sell WhatsApp group promotions in Nigeria.`} />
      <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-6">
          <img src={logo} alt="Idey Buy" className="w-20 h-20 rounded-2xl mx-auto mb-4 shadow-lg" />
          <h1 className="text-2xl font-bold">{isLogin ? "Welcome Back" : "Join Idey Buy"}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isLogin ? "Sign in to the marketplace" : "Connect businesses with WhatsApp promoters"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div className="space-y-2">
                <Label className="text-xs font-medium">I am a...</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUserType("business")}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                      userType === "business" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <Briefcase size={20} className={userType === "business" ? "text-primary" : "text-muted-foreground"} />
                    <span className="text-xs font-bold">Business</span>
                    <span className="text-[9px] text-muted-foreground">I want to promote</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserType("promoter")}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                      userType === "promoter" ? "border-accent bg-accent/10" : "border-border hover:border-accent/40"
                    }`}
                  >
                    <Megaphone size={20} className={userType === "promoter" ? "text-accent" : "text-muted-foreground"} />
                    <span className="text-xs font-bold">Promoter</span>
                    <span className="text-[9px] text-muted-foreground">I have WhatsApp groups</span>
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input id="username" placeholder="Choose a username" value={username} onChange={(e) => setUsername(e.target.value)} required={!isLogin} />
              </div>
            </>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </div>

          <Button type="submit" className="w-full bg-gradient-to-r from-primary to-accent text-white" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button onClick={() => setIsLogin(!isLogin)} className="text-sm text-primary hover:underline">
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>

        {!isLogin && (
          <p className="text-xs text-muted-foreground text-center mt-4">
            🎁 Get 5 free credits when you sign up + daily login rewards!
          </p>
        )}
      </Card>
    </div>
    </>
  );
};

export default Auth;

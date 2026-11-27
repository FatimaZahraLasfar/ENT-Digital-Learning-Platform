import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, EyeOff, GraduationCap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
  
    try {
      const response = await fetch("http://localhost:8000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: email,
          password: password
        }),
      });
  
      const data = await response.json();
      
      if (response.ok) {
        login({
          id: data.email,
          name: data.name,
          email: data.email,
          role: data.role,
          current_filiere_id: undefined
        }, data.access_token);
        
        switch(data.role) {
          case 'admin': navigate('/admin'); break;
          case 'teacher': navigate('/'); break;
          default: navigate('/');
        }
      } else {
        toast.error(data.detail || "Login failed");
      }
    } catch (error) {
      toast.error("Network error");
    }
  };

  const togglePasswordVisibility = () => setShowPassword(!showPassword); 

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F4EC] px-4">
      <Card className="w-full max-w-md shadow-xl border-0 overflow-hidden bg-white">
        {/* Top accent bar */}
        <div className="h-1.5 bg-gradient-to-r from-[#FF8FB7] via-[#E83C91] to-[#43334C]"></div>
        
        <CardHeader className="space-y-4 pt-8">
          <div className="flex justify-center mb-2">
            <div className="flex flex-col items-center mb-4">
              <div className="p-4 rounded-full bg-gradient-to-br from-[#FF8FB7]/20 to-[#E83C91]/20 mb-3">
                <GraduationCap className="h-12 w-12 text-[#43334C]" />
              </div>
              <div className="h-1 w-20 bg-gradient-to-r from-[#FF8FB7] to-[#E83C91] rounded-full" />
            </div>
          </div>
          <div className="text-center space-y-2">
            <CardTitle className="text-3xl font-bold text-[#43334C]">
              Portail Éducatif
            </CardTitle>
            <CardDescription className="text-[#43334C]/80">
              Connectez-vous à votre espace personnel
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="email" className="text-[#43334C] font-medium">
                Email institutionnel
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="prenom_nom@um5.ac.ma"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-[#43334C]/20 focus:border-[#E83C91] focus:ring-[#E83C91]/20 text-[#43334C]"
              />
            </div>

            <div className="space-y-3 relative">
              <Label htmlFor="password" className="text-[#43334C] font-medium">
                Mot de passe
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10 border-[#43334C]/20 focus:border-[#E83C91] focus:ring-[#E83C91]/20 text-[#43334C]"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-0 text-[#43334C]/50 hover:text-[#E83C91] hover:bg-transparent"
                  onClick={togglePasswordVisibility}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </Button>
              </div>
            </div>

            <Button 
              className="w-full bg-gradient-to-r from-[#FF8FB7] to-[#E83C91] hover:from-[#FF8FB7]/90 hover:to-[#E83C91]/90 text-white font-semibold shadow-md hover:shadow-lg transition-all duration-300"
              type="submit"
            >
              Se connecter
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-[#43334C]/10 pt-6">
          <div className="text-center text-sm text-[#43334C]/80">
            Nouveau étudiant ? {" "}
            <Link 
              to="/register" 
              className="text-[#E83C91] hover:text-[#43334C] font-semibold underline underline-offset-4 transition-colors"
            >
              Valider mon compte
            </Link>
          </div>
          <div className="text-xs text-[#43334C]/60 text-center">
            © {new Date().getFullYear()} ESTS - Tous droits réservés
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default LoginPage;
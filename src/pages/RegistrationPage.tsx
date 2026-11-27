import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";

const RegistrationPage: React.FC = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [cne, setCne] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [registrationData, setRegistrationData] = useState<{
    email: string;
    password: string;
    status: string;
  } | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch("http://localhost:8002/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          cne: cne,
          birth_date: birthDate 
        }),
      });
  
      const data = await response.json();
  
      if (data.status === "exists" || data.status === "created") {
        setRegistrationData({
          email: data.email,
          password: data.password,
          status: data.status
        });
        toast.success(data.message);
      } else {
        toast.warning(data.message || "Student not found in the system");
      }
    } catch (error) {
      toast.error("Error during registration");
      console.error(error);
    }
  };
  
  if (registrationData) {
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
            <CardTitle className="text-3xl font-bold text-[#43334C] text-center">
              {registrationData.status === "exists" ? "Compte Existant" : "Compte Créé"}
              <span className="block text-xl mt-2 font-medium text-[#43334C]/90">
                {registrationData.status === "exists" 
                  ? "Informations de votre compte" 
                  : "Nouveaux identifiants générés"}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label className="text-[#43334C] font-medium">Email Institutionnel</Label>
              <div className="p-3 border-2 border-[#43334C]/20 rounded-xl bg-white">
                <span className="text-[#43334C] font-semibold">{registrationData.email}</span>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-[#43334C] font-medium">Mot de Passe</Label>
              <div className="p-3 border-2 border-[#43334C]/20 rounded-xl bg-white">
                <span className="text-[#43334C] font-semibold">{registrationData.password}</span>
              </div>
            </div>

            <div className="text-sm text-center text-[#E83C91] font-bold">
              Conservez ces informations en lieu sûr
            </div>

            <Button 
              onClick={() => navigate("/login", { state: { email: registrationData.email } })}
              className="w-full bg-gradient-to-r from-[#FF8FB7] to-[#E83C91] hover:from-[#FF8FB7]/90 hover:to-[#E83C91]/90 text-white font-semibold h-12 shadow-md hover:shadow-lg transition-all duration-300"
            >
              Accéder à la Connexion
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
          <CardTitle className="text-3xl font-bold text-[#43334C] text-center">
            Validation de Compte
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <Label htmlFor="firstName" className="text-[#43334C] font-medium">Prénom</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="border-[#43334C]/20 focus:border-[#E83C91] focus:ring-[#E83C91]/20 h-12 text-[#43334C]"
                  required
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="lastName" className="text-[#43334C] font-medium">Nom</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="border-[#43334C]/20 focus:border-[#E83C91] focus:ring-[#E83C91]/20 h-12 text-[#43334C]"
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label htmlFor="cne" className="text-[#43334C] font-medium">CNE</Label>
              <Input
                id="cne"
                value={cne}
                onChange={(e) => setCne(e.target.value)}
                className="border-[#43334C]/20 focus:border-[#E83C91] focus:ring-[#E83C91]/20 h-12 text-[#43334C]"
                required
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="birthDate" className="text-[#43334C] font-medium">Date de Naissance</Label>
              <Input
                id="birthDate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="border-[#43334C]/20 focus:border-[#E83C91] focus:ring-[#E83C91]/20 h-12 text-[#43334C] [&::-webkit-calendar-picker-indicator]:invert-[40%]"
                required
              />
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-to-r from-[#FF8FB7] to-[#E83C91] hover:from-[#FF8FB7]/90 hover:to-[#E83C91]/90 text-white font-semibold h-12 shadow-md hover:shadow-lg transition-all duration-300"
            >
              Valider mon Compte
            </Button>

            <div className="text-center text-sm text-[#43334C]/80 mt-4">
              Déjà un compte ?{" "}
              <Link 
                to="/login" 
                className="text-[#E83C91] hover:text-[#43334C] font-semibold underline underline-offset-4 transition-colors"
              >
                Se connecter
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default RegistrationPage;
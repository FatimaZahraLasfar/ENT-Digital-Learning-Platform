import React from "react";
import DashboardCard from "@/components/dashboard/DashboardCard";
import { 
  Mail, 
  FileText, 
  Calendar, 
  Wrench, 
  Brain, 
  MessageCircle, 
  LayoutDashboard,
  GraduationCap 
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const role = user?.role;

  // Define dashboard cards
  const cards = [
    {
      id: "messagerie",
      title: "Messagerie",
      description: "Messagerie électronique des étudiants de l'université",
      icon: <Mail className="h-8 w-8" />,
      link: "/messagerie",
      roles: ["student", "teacher", "admin"],
      iconBgColor: "from-[#FF8FB7]/20 to-[#E83C91]/20",
      iconColor: "text-[#E83C91]"
    },
    {
      id: "notes",
      title: "Notes",
      description: "Consulter vos notes aux épreuves",
      icon: <FileText className="h-8 w-8" />,
      link: "/notes",
      roles: ["student", "teacher", "admin"],
      iconBgColor: "from-[#FF8FB7]/20 to-[#E83C91]/20",
      iconColor: "text-[#E83C91]"
    },
    {
      id: "calendrier",
      title: "Calendrier des examens",
      description: "Consulter votre calendrier aux examens",
      icon: <Calendar className="h-8 w-8" />,
      link: "/calendrier",
      roles: ["student", "teacher", "admin"],
      iconBgColor: "from-[#FF8FB7]/20 to-[#E83C91]/20",
      iconColor: "text-[#E83C91]"
    },
    {
      id: "demande",
      title: "Demande d'intervention",
      description: "Assistance aux utilisateurs de l'université",
      icon: <Wrench className="h-8 w-8" />,
      link: "/demande",
      roles: ["student", "teacher", "admin"],
      iconBgColor: "from-[#FF8FB7]/20 to-[#E83C91]/20",
      iconColor: "text-[#E83C91]"
    },
    {
      id: "cours",
      title: "Cours en ligne",
      description: "Accéder à la plateforme pédagogique de l'université",
      icon: <Brain className="h-8 w-8" />,
      link: "/cours",
      roles: ["student", "teacher", "admin"],
      iconBgColor: "from-[#FF8FB7]/20 to-[#E83C91]/20",
      iconColor: "text-[#E83C91]"
    },
    {
      id: "assistance",
      title: "Assistance ENT",
      description: "Faire aux questions sur votre Environnement Numérique de Travail",
      icon: <MessageCircle className="h-8 w-8" />,
      link: "/messagerie",
      roles: ["student", "teacher", "admin"],
      iconBgColor: "from-[#FF8FB7]/20 to-[#E83C91]/20",
      iconColor: "text-[#E83C91]"
    },
  ];

  // Filter cards based on user role
  const filteredCards = cards.filter((card) => card.roles.includes(role || ""));

  return (
    <div className="min-h-screen bg-[#F8F4EC] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header with icon */}
        <div className="mb-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 rounded-full bg-gradient-to-br from-[#FF8FB7]/20 to-[#E83C91]/20">
              <LayoutDashboard className="h-8 w-8 text-[#43334C]" />
            </div>
            <h1 className="text-3xl font-bold text-[#43334C]">Tableau de bord</h1>
          </div>
          
          {/* Welcome message */}
          {user && (
            <div className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm border border-[#43334C]/10">
              <div className="p-2 rounded-full bg-gradient-to-br from-[#FF8FB7]/10 to-[#E83C91]/10">
                <GraduationCap className="h-5 w-5 text-[#43334C]" />
              </div>
              <div>
                <p className="text-[#43334C] font-medium">
                  Bienvenue, <span className="text-[#E83C91] font-semibold">{user.name}</span>
                </p>
                <p className="text-sm text-[#43334C]/70">
                  Accédez à tous vos services depuis ce tableau de bord
                </p>
              </div>
            </div>
          )}
        </div>
        
        {/* Dashboard cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCards.map((card) => (
            <DashboardCard
              key={card.id}
              title={card.title}
              description={card.description}
              icon={card.icon}
              link={card.link}
              // iconBgColor={card.iconBgColor}
              // iconColor={card.iconColor}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
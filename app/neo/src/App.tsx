import { useEffect, useState } from "react";
import { useRoute } from "@/lib/router";
import { Accueil, Splash } from "@/pages/Accueil";
import { Commencer } from "@/pages/Commencer";
import { Profil } from "@/pages/Equipe";
import { Connecter } from "@/pages/Robot";
import { Controler } from "@/pages/Controler";
import { CoderPage } from "@/pages/Coder";
import { Apprendre } from "@/pages/Apprendre";
import { Projets } from "@/pages/Projets";

export default function App() {
    const route = useRoute();
    const [splash, setSplash] = useState(true);

    useEffect(() => {
        const t = setTimeout(() => setSplash(false), 1400);
        return () => clearTimeout(t);
    }, []);

    if (splash) return <Splash />;

    switch (route.page) {
        case "commencer": return <Commencer />;
        case "connecter": return <Connecter />;
        case "controler": return <Controler />;
        case "coder": return <CoderPage id={route.id} />;
        case "apprendre": return <Apprendre />;
        case "projets": return <Projets />;
        case "profil": return <Profil />;
        default: return <Accueil />;
    }
}

import { useEffect, useState } from "react";
import { useRoute, type Route } from "@/lib/router";
import { Accueil, Splash } from "@/pages/Accueil";
import { Commencer } from "@/pages/Commencer";
import { Profil } from "@/pages/Equipe";
import { Connecter } from "@/pages/Robot";
import { Controler } from "@/pages/Controler";
import { CoderPage } from "@/pages/Coder";
import { Apprendre } from "@/pages/Apprendre";
import { Projets } from "@/pages/Projets";
import { GrandEcran } from "@/grand-ecran/GrandEcran";
import { useGrandEcran } from "@/grand-ecran/useGrandEcran";

export default function App() {
    const route = useRoute();
    const grand = useGrandEcran();
    const [splash, setSplash] = useState(true);

    useEffect(() => {
        const t = setTimeout(() => setSplash(false), 1400);
        return () => clearTimeout(t);
    }, []);

    if (splash) return <Splash />;

    // Tablette et ordinateur : la version « site ». La connexion au robot et
    // le binôme sont partagés (mêmes modules), on passe de l'un à l'autre sans
    // rien perdre quand on tourne la tablette ou redimensionne la fenêtre.
    if (grand) return <GrandEcran route={route} page={phonePage(route)} />;

    return phonePage(route);
}

/** Les pages de l'app téléphone, inchangées. */
function phonePage(route: Route) {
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

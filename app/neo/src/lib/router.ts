// ─── Navigation très simple par « # » dans l'adresse ─────────────────────────
// #/            accueil
// #/coder/<id>  éditeur de code sur un projet
// Le bouton « retour » du navigateur et du téléphone marche tout seul.

import { useEffect, useState } from "react";

export type Route =
    | { page: "accueil" }
    | { page: "commencer" }
    | { page: "connecter" }
    | { page: "controler" }
    | { page: "coder"; id: string }
    | { page: "apprendre" }
    | { page: "projets" }
    | { page: "profil" };

function parse(hash: string): Route {
    const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    switch (parts[0]) {
        case "commencer": return { page: "commencer" };
        case "connecter": return { page: "connecter" };
        case "controler": return { page: "controler" };
        case "coder": return parts[1] ? { page: "coder", id: parts[1] } : { page: "projets" };
        case "apprendre": return { page: "apprendre" };
        case "projets": return { page: "projets" };
        case "profil": return { page: "profil" };
        default: return { page: "accueil" };
    }
}

export function href(route: Route): string {
    if (route.page === "accueil") return "#/";
    if (route.page === "coder") return `#/coder/${encodeURIComponent(route.id)}`;
    return `#/${route.page}`;
}

export function go(route: Route) {
    window.location.hash = href(route);
}

export function back() {
    if (window.history.length > 1) window.history.back();
    else go({ page: "accueil" });
}

export function useRoute(): Route {
    const [route, setRoute] = useState(() => parse(window.location.hash));
    useEffect(() => {
        const on = () => { setRoute(parse(window.location.hash)); window.scrollTo(0, 0); };
        window.addEventListener("hashchange", on);
        return () => window.removeEventListener("hashchange", on);
    }, []);
    return route;
}

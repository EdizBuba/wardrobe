"use client";
import { useEffect, useRef, useState } from "react";
import { BookmarkPlus } from "lucide-react";
import { bookmarkletHref } from "./bookmarklet";

export function BookmarkletInstall() {
  const link = useRef<HTMLAnchorElement>(null);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    // React refuses javascript: URLs in JSX, so the link gets it directly.
    link.current?.setAttribute("href", bookmarkletHref(window.location.origin));
  }, []);
  return (
    <section className="panel">
      <h2>Bouton « Ajouter à Wardrobe »</h2>
      <p className="muted">
        Glissez ce bouton dans la barre de favoris de votre navigateur. Sur la
        fiche d’un vêtement, cliquez dessus : le nom, la marque, la couleur, la
        matière et les photos sont repris, et le formulaire s’ouvre déjà rempli.
      </p>
      <p>
        <a
          ref={link}
          className="bookmarklet-link"
          draggable
          onClick={(event) => {
            event.preventDefault();
            setHint(true);
          }}
        >
          <BookmarkPlus size={17} />
          Ajouter à Wardrobe
        </a>
      </p>
      {hint && (
        <p className="small muted" role="status">
          Ne cliquez pas ici : glissez le bouton dans votre barre de favoris
          (Ctrl+Maj+B pour l’afficher), puis utilisez-le sur la page d’un
          article.
        </p>
      )}
    </section>
  );
}

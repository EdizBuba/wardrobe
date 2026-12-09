# État du projet

Wardrobe est déployé sur https://wardrobe.ediz-buba.com. Le MVP comprend les comptes, les préférences, les emplacements, les vêtements avec photos privées, l'import d'un lien produit (avec fallback nom/marque et photo manuelle si le site bloque), le bouton « Ajouter à Wardrobe » qui reprend matière et photos depuis la page de l'article, les tenues et variantes, le calendrier, la page Aujourd'hui et l'historique.

Les contrôles locaux passent : lint, vérification TypeScript, 32 tests unitaires et d'interface, 9 tests d'intégration PostgreSQL et build de production. La CI exécute aussi le parcours complet avec Chromium. Les vérifications de production couvrent HTTPS, les migrations, l'authentification, l'isolation entre comptes et la persistance de la base et des photos après redémarrage.

Une fusion dans main déclenche le déploiement après le contrôle verify. Les sauvegardes du VPS et une copie chiffrée sur le PC ont été testées. La copie PC dépend de la disponibilité de la machine.

L'installation PWA sur un téléphone physique et les tests de charge restent à faire. Le partage, les statistiques avancées, la météo et le mode hors ligne ne sont pas prévus dans le MVP. Les procédures sont dans [deployment.md](deployment.md).

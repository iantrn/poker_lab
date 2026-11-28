# Bordeaux — nouvelle table de jeu
- Identité carbone / anthracite / bordeaux / rubis ; le bleu est réservé aux dos des cartes.
- 52 faces SVG, dos bleu, tapis horizontal et portrait, silhouette sans cadre ni ombre, trois fonds de boutons SVG sans texte.
- Sièges de 2 à 9 : héros en bas au centre, nom et position au-dessus, cartes inclinées en V sur le buste, stack en dessous. Les cartes des adversaires restent cachées jusqu'au showdown, les cartes des joueurs couchés sont masquées.
- Le format 6-max reste disponible pour la compatibilité des sessions existantes ; le mode 9-max permet 2 à 9 joueurs.
- Le solveur reste limité à six participants actifs ; les ranges préflop existantes ne sont pas recalculées pour 9-max.
- Les tests de moteur sont étendus aux tables de 7, 8 et 9 joueurs ; les tests de géométrie vérifient les 16 dispositions.
- La validation réelle sur mobile et la vérification des parcours navigateur restent nécessaires avant fusion.

Les actions de mise/relance affichent le montant sélectionné ; le raccourci Tapis sélectionne la mise maximale. Les tests navigateur sont adaptés à la géométrie Bordeaux, et un test de session 9-max réelle a été ajouté.

Les all-ins inférieurs à la taille minimale d'une mise/relance complète conservent une action Tapis séparée. Les vérifications statiques de cardinalité, symétrie et bornes ont réussi sur les 16 dispositions ; aucune exécution navigateur ou CI n'est revendiquée.

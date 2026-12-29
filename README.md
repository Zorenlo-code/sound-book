# Carnet de son

Une application pour jouer de la guitare électrique dans le navigateur : amplis simulés (Neural Amp Modeler), pédales, boucles, batterie, et un « carnet » de sons par morceau.

Aucun compte, aucun serveur : le son est traité sur votre appareil et n'est envoyé nulle part.

## Ce qu'il faut
- Une interface entre la guitare et l'appareil (iRig ou autre interface USB).
- Un casque **filaire**, branché sur l'interface (le Bluetooth ajoute un délai injouable).
- Chrome ou Edge.

| Appareil | Branchement | À savoir |
|---|---|---|
| Mac | USB | |
| PC Windows | USB | Chrome n'utilise pas les pilotes ASIO : le délai est plus élevé qu'avec un logiciel de studio. |
| Android | USB-C (adaptateur OTG si besoin) | Le délai dépend beaucoup du téléphone. La sortie suit ce qui est branché. |

## Utiliser
Ouvrez l'adresse du site, cliquez sur le bouton marche et autorisez le micro (c'est par là que passe la guitare).

Pour l'installer comme une application : sur PC, icône d'installation dans la barre d'adresse ; sur Android, menu ⋮ puis « Ajouter à l'écran d'accueil ». Après une première ouverture, elle fonctionne sans connexion.

Vos réglages et vos morceaux restent dans le navigateur de l'appareil.

## Mettre en ligne (GitHub Pages)
1. Envoyez ces fichiers sur la branche `main` de votre dépôt (avec le dossier `.github`).
2. Dans le dépôt : **Settings → Pages → Source : GitHub Actions**.
3. Onglet **Actions** : lancez « Publier l'application » (ou faites un nouvel envoi). L'adresse s'affiche à la fin.

## Développer
```
npm ci
npm test
npm run build   # dist/Studio Guitare.html (un seul fichier) et dist/web/ (site)
```

## Licences et crédits
Le projet est distribué sous **GPL v3** (fichier `LICENSE`).

- Captures d'amplis JCM2000, JVM, Twin Reverb, Mark IV, ENGL, Orange, Laney, Sovtek : [pelennor2170/NAM_models](https://github.com/pelennor2170/NAM_models), GPL v3.
- Captures des amplis Peavey 5150, Peavey JSX (Helga B), Vox AC15 (Phillipe P), Friedman Dirty Shirley (Sascha S), Marshall JCM900 (Tim R) et des pédales TS9 (Tim R), OD808, SD-1 (Phillipe P), DS-1, Klon (Keith B), HM-2 (Peter N) : [pelennor2170/NAM_models](https://github.com/pelennor2170/NAM_models), GPL v3.
- Moteur, autres captures (Deluxe Reverb, JCM800, AC10, Dumble, JC-120, 5150) et réponses impulsionnelles : [tone-3000/neural-amp-modeler-wasm](https://github.com/tone-3000/neural-amp-modeler-wasm), licence MIT (`assets/LICENSE-nam`).
- Notes de guitare de la battle : « Electric Guitar FSBS (direct) », [FreePats](http://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html), CC0 (domaine public).
- Police Caveat : SIL Open Font License (`assets/carnet/OFL-caveat.txt`).

Projet personnel, sans lien avec les artistes, les titres ou les marques cités : ces noms servent seulement à décrire le son recherché.

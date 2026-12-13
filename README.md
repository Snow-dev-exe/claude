<p align="center">
  <img src="build/icon.png" width="132" alt="Icône de Kairos">
</p>

<h1 align="center">Kairos</h1>

<p align="center">
  <em>« Voici maintenant le temps favorable. »</em> — 2 Corinthiens 6:2<br>
  Versets de la Bible et heures miroirs, sur iPhone, Android et ordinateur.<br>
  <strong>Créée par Mylan.</strong>
</p>

---

## Ce que fait Kairos

- **La Parole au bon moment** : 131 versets de la Bible Louis Segond (1910), classés en 12 thèmes (paix, force, confiance, amour, espérance…). Un verset du jour, des favoris ♥ et le partage d'un verset en un geste.
- **Les heures miroirs** : les 24 heures doubles — 00h00, 01h01, 02h02 … 12h12, 13h13 … 23h23. Pour chacune, Kairos explique ce à quoi elle correspond : son message, l'ange gardien de ce moment (tradition des 72 anges) et un verset qui l'accompagne. Quand une heure miroir arrive pendant que l'application est ouverte, elle se révèle à l'écran.
- **Des rappels qui arrivent vraiment** : une notification à chaque heure miroir choisie (par défaut de 07h07 à 23h23) et des rappels de versets aux heures de ton choix (par défaut 07h30, 12h45 et 21h45), même application fermée et après un redémarrage.
- **Des sons religieux** : une cloche d'église pour les heures miroirs, une harpe pour les versets. Ce sont des sons originaux créés pour Kairos ; on peut les écouter ou les couper dans *Réglages › Sons religieux*.
- **Un emblème 3D** animé aux couleurs chaudes (or, ambre, bordeaux). Si l'appareil ne gère pas la 3D, une version fixe prend sa place.
- **Kairos te dit quand il y a un souci** : un bandeau apparaît dès que quelque chose empêche les rappels (notifications refusées, rappels disparus, erreur…), avec le bouton pour corriger. Le détail est dans *Réglages › Diagnostic*, avec un rapport à copier.
- **Privée** : pas de compte, pas de publicité, rien n'est envoyé sur Internet. Tout reste sur l'appareil et fonctionne hors ligne.

## Installer Kairos

Les fichiers d'installation sont fabriqués automatiquement par GitHub à chaque mise à jour. Ils sont sur la page
**[Kairos — dernière version](https://github.com/Snow-dev-exe/claude/releases/tag/kairos-latest)** :

| Appareil | Fichier à télécharger |
|---|---|
| Android | `Kairos-1.0.0-android.apk` |
| iPhone | `Kairos-1.0.0-iphone.ipa` |
| Windows | `Kairos-Setup-1.0.0.exe` |
| Mac | `Kairos-1.0.0-mac.dmg` |
| Linux | `Kairos-1.0.0-linux.AppImage` |

### Android

1. Sur le téléphone, ouvre la page ci-dessus et télécharge `Kairos-…-android.apk`.
2. Ouvre le fichier téléchargé. Android demande d'autoriser l'installation depuis ton navigateur (ou ton gestionnaire de fichiers) : accepte, puis touche **Installer**.
3. Si Play Protect affiche un avertissement, touche **Plus de détails › Installer quand même** : c'est normal pour une application privée qui n'est pas sur le Play Store.
4. Ouvre Kairos et **autorise les notifications** quand il le demande, puis touche *Rappels › Tester une notification*.

Pour des rappels parfaitement à l'heure :
- Les mises à jour s'installent par-dessus l'ancienne version, sans rien perdre (réglages et favoris restent).
- Sur Xiaomi, Huawei, Oppo, Samsung… le mode économie de batterie peut retarder les notifications : dans *Paramètres › Applications › Kairos › Batterie*, choisis **Sans restriction** (et active le **Démarrage automatique** sur Xiaomi).
- Ouvre Kairos au moins une fois toutes les deux semaines pour prolonger les rappels. Si tu oublies, Kairos t'envoie un petit rappel avant la fin.

### iPhone

Apple n'autorise pas l'installation directe d'un fichier `.ipa` : il doit d'abord être signé avec ton identifiant Apple. Le plus simple :

1. Sur un ordinateur (Windows ou Mac), installe **[Sideloadly](https://sideloadly.io/)** (ou **[AltStore](https://altstore.io/)**).
2. Branche l'iPhone en USB, glisse `Kairos-…-iphone.ipa` dans Sideloadly, entre ton identifiant Apple et lance l'installation.
3. Sur l'iPhone : *Réglages › Général › VPN et gestion de l'appareil* › ton identifiant › **Faire confiance**.
4. Active le **Mode développeur** si l'iPhone le demande (*Réglages › Confidentialité et sécurité › Mode développeur*), puis redémarre.
5. Ouvre Kairos et **autorise les notifications**.

À savoir :
- Avec un identifiant Apple gratuit, l'application doit être re-signée **tous les 7 jours** (Sideloadly et AltStore savent le faire automatiquement quand l'ordinateur est allumé sur le même Wi-Fi). Avec un compte Apple Developer (99 €/an), la signature dure un an.
- iOS limite chaque application à 64 notifications programmées : Kairos répartit ce quota tout seul (les heures miroirs se répètent chaque jour, les versets sont prévus pour deux semaines). Ouvre Kairos de temps en temps pour prolonger ; un rappel te prévient avant la fin.

### Windows

1. Télécharge `Kairos-Setup-….exe` et lance-le.
2. Windows SmartScreen peut afficher « Windows a protégé votre ordinateur » (l'installeur n'a pas de certificat payant) : clique sur **Informations complémentaires › Exécuter quand même**.
3. Kairos se lance tout seul à l'ouverture de session et reste dans la zone de notification (près de l'horloge) pour envoyer les rappels. Fermer la fenêtre ne l'arrête pas : clic droit sur l'icône › **Quitter** pour l'arrêter.

Pour voir les notifications : *Paramètres › Système › Notifications* › Kairos doit être activé (et le mode « Ne pas déranger » désactivé).

### Mac

1. Télécharge `Kairos-…-mac.dmg`, ouvre-le et glisse **Kairos** dans **Applications**.
2. Au premier lancement, macOS indique qu'il ne peut pas vérifier le développeur : ouvre *Réglages Système › Confidentialité et sécurité* et clique sur **Ouvrir quand même** (en bas de la page).
3. Autorise les notifications quand macOS le demande (sinon : *Réglages Système › Notifications › Kairos*).

Si macOS affiche « Kairos est endommagé », ouvre le Terminal et tape :
`xattr -dr com.apple.quarantine /Applications/Kairos.app`

### Linux

Rends le fichier exécutable (`chmod +x Kairos-…-linux.AppImage`) puis lance-le. Les notifications passent par le service de notifications du bureau (GNOME, KDE…).

## Si quelque chose ne va pas

- **Dans l'application** : un bandeau en haut de l'écran signale tout problème, avec le bouton pour le corriger. *Réglages › Diagnostic* montre l'état complet (autorisation, rappels programmés, précision à la minute, sauvegarde, erreurs récentes) et le bouton **Copier le rapport**.
- **Pas de notification ?** Vérifie l'autorisation dans les réglages de l'appareil, puis touche *Rappels › Tester une notification*.
- **Fabrication des fichiers** : si une version n'a pas pu être fabriquée, la page *Actions* du dépôt affiche l'erreur en rouge, résumée en haut de la page.

## Garder Kairos privé

Ce dépôt est actuellement **public** : n'importe qui peut voir le code et télécharger l'application. Pour la garder privée :
*Settings › General › Danger Zone › Change repository visibility › Make private*.

En privé, il faut être connecté à ton compte GitHub pour télécharger les fichiers. La fabrication automatique consomme alors des minutes du forfait gratuit (2 000 min/mois à ce jour, les minutes Mac comptent ×10 et Windows ×2) : une fabrication complète en utilise environ 45. Elle se relance aussi à la main : *Actions › Fabriquer Kairos › Run workflow*.

### Clé de signature Android personnelle (facultatif)

L'APK est signé avec une clé de développement incluse dans le projet, pour que chaque mise à jour s'installe par-dessus la précédente. Pour utiliser ta propre clé :

1. Crée-la : `keytool -genkeypair -v -keystore kairos.keystore -alias kairos -keyalg RSA -keysize 2048 -validity 36500`
2. Dans *Settings › Secrets and variables › Actions*, ajoute `KAIROS_KEYSTORE_BASE64` (le fichier encodé : `base64 -w0 kairos.keystore`), `KAIROS_KEYSTORE_PASSWORD`, `KAIROS_KEY_ALIAS` et `KAIROS_KEY_PASSWORD`.

Attention : en changeant de clé, il faudra désinstaller une fois l'ancienne version.

## Pour les développeurs

- Application web React + TypeScript (Vite), emblème 3D avec Three.js.
- iPhone et Android avec Capacitor (notifications locales natives), ordinateur avec Electron (rappels gérés par un planificateur intégré, icône dans la zone de notification).
- `npm run dev` lance la version web, `npm test` vérifie les heures miroirs, les anges, les versets et la planification des rappels, `npm run electron:dev` lance la version ordinateur.
- `tools/` contient les générateurs : versets (`build-verses.py`), icônes (`make-icons.mjs`) et sons (`make-sounds.py`).

## Sources

- Bible : [Louis Segond 1910](https://ebible.org/find/details.php?id=fraLSG) (domaine public), via eBible.org.
- Significations des heures miroirs et anges gardiens (tradition populaire, à titre spirituel) : [Buzzwebzine — 00h00](https://www.buzzwebzine.fr/heure-miroir-00h00-signification/), [Alucare — 12h12](https://www.alucare.fr/heure-miroir-12h12-decouvre-la-signification-secrete/), [Alucare — 20h20](https://www.alucare.fr/heure-miroir-20h20-decouvre-la-signification-secrete/), [Buzzwebzine — 20h20](https://www.buzzwebzine.fr/signification-heure-miroir-20h20-detaches-libres-patients/), [Topito](https://www.topito.com/top-heures-miroirs-signification), [Mon horoscope du jour](https://www.mon-horoscope-du-jour.com/numerologie/quotidien/heures-mirroirs/).

<p align="center"><sub>Kairos — créée par Mylan.</sub></p>

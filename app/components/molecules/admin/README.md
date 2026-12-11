# Module d'Administration

Ce module contient les composants d'administration de l'application Toolbox IA.

## Structure

```
admin/
├── user-administration/          # Page principale d'administration des utilisateurs
│   ├── user-administration.vue
│   └── user-administration.component.ts
└── user-role-management/         # Composant de gestion des rôles
    ├── user-role-management.vue
    └── user-role-management.component.ts
```

## Administration des utilisateurs

### Fonctionnalités

- **Liste paginée des utilisateurs** avec les informations suivantes :
  - Email
  - Prénom et nom
  - Statut (actif/inactif)
  - Rôles assignés

- **Gestion des rôles** :
  - Attribution de rôles multiples à un utilisateur
  - Retrait de rôles
  - Visualisation des rôles disponibles avec leurs descriptions

### Accès

L'administration des utilisateurs est accessible uniquement aux administrateurs via :
- URL : `/admin/users`
- Menu du header (icône utilisateur) → "Administration des utilisateurs"

### Permissions

Seuls les utilisateurs avec le rôle `TOOLBOX_IA_ADMIN` peuvent accéder à cette page.

## Endpoints utilisés

Le module utilise les endpoints suivants du service `UsersService` :

- `GET /users` - Liste paginée des utilisateurs avec leurs rôles
- `GET /roles` - Liste des rôles disponibles dans le système
- `PUT /users/{email}/roles` - Remplace tous les rôles d'un utilisateur
- `GET /users/{email}/roles` - Récupère les rôles d'un utilisateur spécifique

## Composants PrimeVue utilisés

- `DataTable` - Tableau paginé des utilisateurs
- `Dialog` - Fenêtre modale de gestion des rôles
- `MultiSelect` - Sélecteur multiple de rôles
- `Tag` - Affichage des badges de rôles et statuts
- `Button` - Boutons d'action
- `Message` - Messages de succès/erreur
- `Skeleton` - États de chargement

## Traductions

Toutes les traductions sont définies dans `fr-FR.ts` sous la clé `admin.users`.

## Développement futur

Améliorations possibles :
- Filtres de recherche dans la liste des utilisateurs
- Tri par colonne
- Export des utilisateurs (CSV/Excel)
- Gestion de la création/suppression d'utilisateurs
- Logs d'audit des changements de rôles

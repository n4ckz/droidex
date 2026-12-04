/// <reference path="../pb_data/types.d.ts" />
/* Fermeture des inscriptions (v1.21.1) : Droidex ferme le 4 janvier 2027.
   createRule = null → plus aucun nouveau compte, y compris via Google : le
   flux OAuth2 ne passe par la règle de création QUE pour un utilisateur
   inconnu (apis/record_auth_with_oauth2.go, oauth2Submit, e.Record == nil) et
   reçoit alors un 403 « Only superusers can perform this action »
   (apis/record_crud.go). Les comptes existants, retrouvés par leur lien
   OAuth2 ou leur email, se connectent et synchronisent normalement.

   Auto-hébergeur qui voudrait rouvrir les inscriptions Google : remettre
   createRule = '@request.context = "oauth2"' (c'est ce que fait le down). */
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  users.createRule = null;
  app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId("users");
  users.createRule = '@request.context = "oauth2"';
  app.save(users);
});

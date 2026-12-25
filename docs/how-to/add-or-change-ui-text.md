# Add or change UI text

Text lives in `frontend/locales/*.json` and is used by frontend and backend alike. For the rules the files follow, see [Message catalogs](../reference/message-catalogs.md).

## Add or change a text

1. Add the key to `frontend/locales/de.json`, the reference language.
2. Add the same key with the same placeholders to every other file in that directory.
3. Use it, in a component:

   ```ts
   const { t } = useI18n();
   t("dashboard.greeting", { name: "Anna" });
   ```

   or in the backend, through the injected `io.sjodur.i18n.Messages`:

   ```java
   messages.get("validation.size", Map.of("min", 2, "max", 50));
   ```

4. Check that the languages match:

   ```bash
   cd frontend && pnpm i18n:check
   ```

The backend copies the files into its jar at build time. Restart it to see a changed text there.

## Add an error code

1. Add `problem.<code>` to every language, or `validation.<code>` for a field error.
2. Add an exception class next to `NotFoundException` in `io.sjodur.api`, and a handler method for it in `ApiExceptionHandler`.
3. Add the code to the table in [HTTP endpoints](../reference/http-endpoints.md#problem-codes).

## Add a language

This example adds French.

1. Copy `frontend/locales/de.json` to `fr.json` and translate the values.
2. Register it in `frontend/locales/index.ts`: import `./fr.json` and add `fr` to the type and the object.
3. Add `"fr"` to `supportedLocales` and `fr: "fr-FR"` to `intlLocale` in `frontend/lib/i18n.ts`.
4. Add `Locale.FRENCH` to `SUPPORTED_LOCALES` in `backend/src/main/java/io/sjodur/i18n/Messages.java`.
5. Adjust `MessagesTest`: it uses French as its example of an unsupported language.
6. Add `"fr"` to `supportedLocales` in both realm files, so that the login page follows:
   - `infra/keycloak/realm-sjodur.json`
   - `deploy/compose/keycloak/realm-sjodur.template.json`
7. Run the checks:

   ```bash
   cd frontend && pnpm i18n:check && pnpm test
   ```

   ```bash
   cd backend && ./gradlew check
   ```

The language switch in the header picks up the new language from `supportedLocales`.

# Add an API endpoint

This guide adds `GET /api/currencies/{code}` as an example. Replace the feature with your own.

## Before you start

- The system runs locally, see [Run Sjodur locally](../tutorials/run-sjodur-locally.md).
- You know which roles are allowed to call the endpoint.

## 1. Create a package for the feature

The backend is packaged by feature, not by layer. Put controller, service and DTOs side by side in `backend/src/main/java/io/sjodur/currencies/`.

`package-info.java` says what belongs into the package:

```java
/** Currencies and their properties, taken from the Java runtime. */
package io.sjodur.currencies;
```

`CurrencyService.java` holds the logic. It throws `NotFoundException` when there is nothing to return; `ApiExceptionHandler` turns that into a 404.

```java
package io.sjodur.currencies;

import io.sjodur.api.NotFoundException;
import java.util.Currency;
import org.springframework.stereotype.Service;

/** Looks up currencies by their ISO 4217 code. */
@Service
class CurrencyService {

    /** A currency and the number of digits after its decimal separator. */
    record CurrencyInfo(String code, int fractionDigits) {}

    CurrencyInfo find(String code) {
        try {
            Currency currency = Currency.getInstance(code);
            return new CurrencyInfo(currency.getCurrencyCode(), currency.getDefaultFractionDigits());
        } catch (IllegalArgumentException e) {
            throw new NotFoundException("currency", code);
        }
    }
}
```

`CurrencyController.java` translates between HTTP and the service and does nothing else.

```java
package io.sjodur.currencies;

import io.sjodur.currencies.CurrencyService.CurrencyInfo;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Read-only access to currencies. */
@RestController
@RequestMapping("/api/currencies")
class CurrencyController {

    private final CurrencyService currencies;

    CurrencyController(CurrencyService currencies) {
        this.currencies = currencies;
    }

    @GetMapping("/{code}")
    CurrencyInfo currency(@PathVariable String code) {
        return currencies.find(code);
    }
}
```

## 2. Decide who can call it

Everything below `/api` requires a valid token without further configuration.

- To require a role, annotate the method with `@PreAuthorize("hasRole('ADMIN')")`.
- To allow anonymous access, place the endpoint below `/api/public/`.
- To identify the caller, add a parameter `@AuthenticationPrincipal Jwt jwt` and use `jwt.getSubject()`.

## 3. Test it

Add `backend/src/test/java/io/sjodur/currencies/CurrencyControllerTest.java`. The `jwt()` helper replaces a real token:

```java
package io.sjodur.currencies;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.sjodur.TestcontainersConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class CurrencyControllerTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    @Test
    void returnsKnownCurrency() throws Exception {
        mvc.perform(get("/api/currencies/EUR").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fractionDigits").value(2));
    }

    @Test
    void unknownCurrencyIsNotFound() throws Exception {
        mvc.perform(get("/api/currencies/nope").with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("not_found"));
    }

    @Test
    void anonymousCallsAreRejected() throws Exception {
        mvc.perform(get("/api/currencies/EUR")).andExpect(status().isUnauthorized());
    }
}
```

Run formatter, checks and tests:

```bash
cd backend && ./gradlew spotlessApply check
```

## 4. Call it from a page

`apiFetch` adds the language and, on writes, the CSRF token:

```ts
import { useApi } from "../../lib/api";
import { readProblem, useProblemText } from "../../lib/problem";

const { apiFetch } = useApi();
const { messageFor } = useProblemText();

const response = await apiFetch("/api/currencies/EUR");
if (!response.ok) {
  console.warn(messageFor(await readProblem(response)));
}
```

Call `useApi()` and `useProblemText()` in the component's `setup`, not in a callback.

## 5. Document it

The build already insists on the comments in the code, see [Document code](document-code.md). In addition, add the endpoint to [HTTP endpoints](../reference/http-endpoints.md) in the same pull request.

A new error code also needs a text: see [Add or change UI text](add-or-change-ui-text.md).

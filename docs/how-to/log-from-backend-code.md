# Log from backend code

Trace id, client address and user id are on every line of an API request without your help. This guide covers what you add yourself. All fields are listed in [Logging](../reference/logging.md).

## Write a log line

```java
private static final Logger log = LoggerFactory.getLogger(TransactionService.class);

log.info("booked");
```

Log ids, counts and states. Never log amounts, names or e-mail addresses.

## Name the entity a block works on

```java
try (var ignored = LogContext.entity("Transaction", transaction.id())) {
    log.info("booked");
}
```

Every line inside the block carries `[Transaction|<id>]`, including lines from code you call. The previous values return when the block ends.

## Give a job its own file

```java
try (var ignored = LogContext.file("import-" + importId)) {
    runImport();
}
```

The lines go to the main log and also to `logs/sjodur.import-<id>.log`. The name may contain letters, digits, `-` and `_`, up to 80 characters.

Files are written in the `local` profile and in `prod` only together with the `file` profile.

## Use the context in another thread

The context belongs to the current thread. Open the block inside the task, not around the call that submits it.

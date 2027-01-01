# Ask a second model once when the first fails

When the first model gives nothing Kilala can use, the server asks one second model, once, inside the same 15 seconds. This replaces the earlier rule of no automatic retry anywhere. The provisional pair is Gemma 4 26B and then SEA-LION v4, both on Workers AI. The blind test decides the final pair.

- **When:** the first model returns an error, gives no reply within 9 seconds, or gives a plan that the server's checks reject. A plan rejected on the device, for a boundary or uncomfortable topic, does not start a second call, because by then the server has finished. The device only reports the request's random IDs, to get the guest's plan back.
- **When not:** the free daily allowance or the application's own limit is used up. A second model on the same account cannot help then.
- **Cost:** each call counts toward the application's 100 attempts a day. The guest uses one of their three plans, and only if a plan is returned. A repeated request ID still never starts another call.
- **Approval:** the second model gets exactly the same approved details, at the same company. The review screen must say that up to two AI models can receive them. A second provider would still need a new consent screen and new approval ([ADR 0002](0002-cloudflare-for-app-and-ai.md)).

We considered letting the guest try again instead. That keeps one approval for each call, but a slow first model would cost the guest 15 seconds and an extra tap. In the final full run the second model would have raised usable plans from 20 to 22 of 22, so the gain is small when the provider is healthy. The first call may still use allowance after Kilala stops waiting for it.

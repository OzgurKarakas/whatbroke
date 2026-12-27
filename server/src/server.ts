import { app } from "./app.ts";
import { env } from "./config/env.ts";

app.listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`Server is running on http://localhost:${env.PORT}`);
});

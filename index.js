import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const config = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV],
  baseOptions: {
    headers: {
      "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
      "PLAID-SECRET": process.env.PLAID_SECRET,
    }
  }
});

const plaid = new PlaidApi(config);

// STEP 1: Create link_token
app.post("/create_link_token", async (req, res) => {
  const response = await plaid.linkTokenCreate({
    user: { client_user_id: "user123" },
    client_name: "Budget App",
    products: ["transactions"],
    country_codes: ["US"],
    language: "en",
  });
  res.json(response.data);
});

// STEP 2: Exchange public_token for access_token
app.post("/exchange_public_token", async (req, res) => {
  const { public_token } = req.body;
  const response = await plaid.itemPublicTokenExchange({ public_token });
  res.json({
    access_token: response.data.access_token,
  });
});

// STEP 3: Pull transactions
app.post("/transactions", async (req, res) => {
  const { access_token } = req.body;
  const response = await plaid.transactionsGet({
    access_token,
    start_date: "2024-01-01",
    end_date: "2024-12-31",
  });
  res.json(response.data.transactions);
});

app.listen(3000, () => console.log("Backend running on :3000"));

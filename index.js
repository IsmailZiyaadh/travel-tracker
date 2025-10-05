import express from "express";
import bodyParser from "body-parser";
import pg from "pg";

const app = express();
const port = 3000;

const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  port: 5432,
  password: "123456",
  database: "world",
});
db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

// Function to fetch visited countries
async function checkVisited() {
  const results = await db.query("SELECT country_code FROM visited_countries");
  let countries = [];
  results.rows.forEach((country) => {
    countries.push(country.country_code);
  });
  return countries;
}

app.get("/", async (req, res) => {
  const countries = await checkVisited();
  res.render("index.ejs", { countries: countries, total: countries.length });
});

app.post("/add", async (req, res) => {
  const countryName = req.body.country.trim(); // Trim whitespace

  try {
    // Step 1: Query the countries table to check if the country name exists
    const countryResult = await db.query(
      "SELECT country_code FROM countries WHERE LOWER(country_name) = LOWER($1)", // Case-insensitive search
      [countryName]
    );

    if (countryResult.rows.length > 0) {
      const countryCode = countryResult.rows[0].country_code; // Get the country code

      // Step 2: Check if the country code already exists in the visited_countries table
      const visitedResult = await db.query(
        "SELECT * FROM visited_countries WHERE country_code = $1",
        [countryCode]
      );

      if (visitedResult.rows.length > 0) {
        // If the country code already exists, send a message
        res.status(400).send("Country already exists in the visited list!");
      } else {
        // Step 3: Insert the country code into the visited_countries table
        await db.query(
          "INSERT INTO visited_countries (country_code) VALUES ($1)",
          [countryCode]
        );

        // Step 4: Redirect to the home page to see the updated list
        res.redirect("/");
      }
    } else {
      // If the country name doesn't exist in the countries table, handle the error
      res.status(404).send("Country not found");
    }
  } catch (err) {
    console.error("Error executing query", err);
    res.status(500).send("Internal Server Error");
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

process.on("SIGINT", () => {
  db.end();
  process.exit();
});

process.on("SIGTERM", () => {
  db.end();
  process.exit();
});
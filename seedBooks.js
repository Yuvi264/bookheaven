require("dotenv").config();
const axios = require("axios");
const mongoose = require("mongoose");
const Book = require("./models/book");

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("MONGO_URI is not defined in .env");
  process.exit(1);
}

const getRandomPrice = () => {
  const min = 200;
  const max = 800;
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

const fetchBooksFromGoogle = async () => {
  const url =
    "https://www.googleapis.com/books/v1/volumes?q=programming&maxResults=40";

  const response = await axios.get(url);
  const items = response.data.items || [];

  const mapped = items
    .map((item) => {
      const info = item.volumeInfo || {};

      const image = info.imageLinks && info.imageLinks.thumbnail;
      const title = info.title;
      const authors = info.authors || [];
      const author = authors[0];
      const desc = info.description;
      const language = info.language;

      if (!image || !title || !author || !desc || !language) {
        return null;
      }

      return {
        url: image,
        title,
        author,
        desc,
        language,
        price: getRandomPrice(),
      };
    })
    .filter(Boolean);

  if (mapped.length < 30) {
    console.warn(
      `Only ${mapped.length} valid books found from Google Books API. Inserting all of them.`
    );
  }

  return mapped.slice(0, Math.max(30, mapped.length));
};

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");

    const books = await fetchBooksFromGoogle();

    if (!books.length) {
      console.log("No books to insert. Exiting.");
      process.exit(0);
    }

    const result = await Book.insertMany(books);
    console.log(`Successfully inserted ${result.length} books.`);
  } catch (err) {
    console.error("Error seeding books:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
    process.exit(0);
  }
};

seed();


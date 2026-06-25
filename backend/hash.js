const bcrypt = require("bcrypt");

bcrypt
  .hash("student123", 12)
  .then((hash) => {
    console.log(hash);
  })
  .catch((err) => {
    console.error(err);
  });

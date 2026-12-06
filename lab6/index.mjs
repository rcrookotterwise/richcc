import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

//setting up database connection pool
const conn = mysql.createPool({
    host: "s554ongw9quh1xjs.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "q13f8abv2sdtm9f7",
    password: "xfkhxd8incyar7z0",
    database: "a5o0slxh0r8zlf40",
    connectionLimit: 10,
    waitForConnections: true
});

//routes
app.get('/', async (req, res) => {
    // res.send('Hello Express app!')
    res.render('index');
});

//Display form for input Author information
app.get("/author/new", (req, res) => {
    res.render("newAuthor");
});

//Add new Author to database
app.post("/author/new", async function(req, res){
    let fName = req.body.fName;
    let lName = req.body.lName;
    let birthDate = req.body.birthDate;
    let deathDate = req.body.deathDate;
    let sex = req.body.sex;
    let profession = req.body.profession;
    let country = req.body.country;
    let portrait = req.body.portrait;
    let biography = req.body.biography;
    let sql = `INSERT INTO q_authors
                (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    let params = [fName, lName, birthDate, deathDate, sex, profession, country, portrait, biography];
    const [rows] = await conn.query(sql, params);
    res.render("newAuthor", 
                {"message": "Author added!"});
});

// Edit an existing author from the database
app.get("/author/edit", async function(req, res) {
    let authorId = req.query.authorId;

    let sql = `SELECT *
               , DATE_FORMAT(dob, '%Y-%m-%d') dobISO
               , DATE_FORMAT(dod, '%Y-%m-%d') dodISO
               FROM q_authors
               WHERE authorId = ?`;
    let params = [authorId];
    const [rows] = await conn.query(sql, params);
    res.render("editAuthor", {"authorInfo":rows[0]})
});

app.post("/author/edit", async function(req, res) {
    let sql = `UPDATE q_authors
               SET firstName = ?,
                   lastName = ?, 
                   dob = ?, 
                   dod = ?, 
                   sex = ?, 
                   profession = ?, 
                   country = ?, 
                   portrait = ?, 
                   biography = ?
               WHERE authorId = ?`;
    
    let params = [req.body.fName, req.body.lName,
                  req.body.birthDate, req.body.deathDate,
                  req.body.sex, req.body.profession,
                  req.body.country, req.body.portrait,
                  req.body.biography, req.body.authorId];

    const [rows] = await conn.query(sql, params);

    res.redirect("/authors");
})

app.get("/authors", async function(req, res) {
    const rows = await getAuthors();
    res.render("authorList", {"authors":rows});
});

app.get("/author/delete", async function(req, res) {
    let authorId = req.query.authorId;

    let sql = `DELETE
               FROM q_authors
               WHERE authorId = ?`;
    let params = [authorId];
    const [rows] = await conn.query(sql, params);
    res.redirect("/authors");
});

app.get("/quotes", async function(req, res) {
    let sql = `SELECT q.quoteId
	            , q.quote
	            , q.category
	            , q.likes
	            , CONCAT(a.firstName,' ',a.lastName) AS authorName
              FROM q_quotes AS q
              INNER JOIN q_authors AS a ON q.authorId = a.authorId
              ORDER BY authorName, category, likes`;
    
    const [quotes] = await conn.query(sql);
    res.render("quoteList", {"quotes":quotes});
});

app.get("/quote/new", async function(req, res) {
    const authors = await getAuthors();
    const categories = await getCategories();
    res.render("newQuote", {"authors":authors, "categories":categories});
});

app.post("/quote/new", async function(req, res) {
    let sql = `INSERT INTO q_quotes (quote, category, authorId)
               VALUES (?, ?, ?)`;
    let params = [req.body.quote, req.body.category, req.body.authorId];
    const [rows] = await conn.query(sql, params);
    res.redirect("/quotes");
});

app.get("/quote/edit", async function(req, res) {
    let quoteId = req.query.quoteId;

    let sql = `SELECT *
               FROM q_quotes
               WHERE quoteId = ?`;
    let params = [quoteId];
    const [quotes] = await conn.query(sql, params);
    const authors = await getAuthors();
    const categories = await getCategories();
    res.render("editQuote", {"quoteInfo":quotes[0], "authors":authors, "categories":categories});
});

app.post("/quote/edit", async function(req, res) {
    let sql = `UPDATE q_quotes
               SET quote = ?,
                   category = ?,
                   authorId = ?
               WHERE quoteId = ?`;
    
    let params = [req.body.quote, req.body.category, req.body.authorId, req.body.quoteId];

    const [rows] = await conn.query(sql, params);

    res.redirect("/quotes");
});

app.get("/quote/delete", async function(req, res) {
    let quoteId = req.query.quoteId;

    let sql = `DELETE
               FROM q_quotes
               WHERE quoteId = ?`;
    let params = [quoteId];
    const [rows] = await conn.query(sql, params);
    res.redirect("/quotes");
});

app.get("/dbTest", async(req, res) => {
   try {
        const [rows] = await conn.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});//dbTest

app.listen(3000, ()=>{
    console.log("Express server running")
})

async function getAuthors() {
     let sql = `SELECT *
               FROM q_authors
               ORDER BY firstName,lastName`;
    
    const [rows] = await conn.query(sql);

    return rows;
}

async function getCategories() {
    let sql = `SELECT DISTINCT category
               FROM q_quotes
               ORDER BY category`;
    
    const [rows] = await conn.query(sql);

    return rows;
}
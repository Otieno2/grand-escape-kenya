require("dotenv").config();
const express=require("express"),path=require("path"),fs=require("fs"),helmet=require("helmet"),session=require("express-session"),rateLimit=require("express-rate-limit"),bcrypt=require("bcryptjs"),Database=require("better-sqlite3");
const app=express(),PORT=process.env.PORT||3000;
const dbPath=path.resolve(process.env.DATABASE_PATH||"./database/grand-escape.db");
fs.mkdirSync(path.dirname(dbPath),{recursive:true});
const db=new Database(dbPath);db.pragma("journal_mode=WAL");db.pragma("foreign_keys=ON");
db.exec(fs.readFileSync(path.join(__dirname,"database/schema.sql"),"utf8"));
app.disable("x-powered-by");app.use(helmet({contentSecurityPolicy:false}));app.use(express.json({limit:"1mb"}));app.use(express.urlencoded({extended:true}));app.use(rateLimit({windowMs:900000,limit:200}));
if(process.env.NODE_ENV==="production"&&!process.env.SESSION_SECRET)throw Error("SESSION_SECRET required in production");
app.use(session({name:"grand_escape_session",secret:process.env.SESSION_SECRET||"development-only-change-me",resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:86400000}}));

// Protect dashboard pages using the role stored in the database
const requirePageRole = (requiredRole) => {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.redirect("/login.html");
        }

        const account = db.prepare(
            "SELECT role FROM users WHERE id = ?"
        ).get(req.session.user.id);

        if (!account || account.role !== requiredRole) {
            return res.status(403).send(
                "Access denied. You do not have permission to view this dashboard."
            );
        }

        next();
    };
};

// Administrator dashboard
app.get(
    ["/admin", "/admin-dashboard.html"],
    requirePageRole("admin"),
    (req, res) => {
        res.sendFile(path.join(__dirname, "public", "admin-dashboard.html"));
    }
);

// Guest dashboard
app.get(
    ["/guest-dashboard", "/guest-dashboard.html"],
    requirePageRole("guest"),
    (req, res) => {
        res.sendFile(path.join(__dirname, "public", "guest-dashboard.html"));
    }
);

// Partner dashboard
app.get(
    ["/partner-dashboard", "/partner-dashboard.html"],
    requirePageRole("partner"),
    (req, res) => {
        res.sendFile(path.join(__dirname, "public", "partner-dashboard.html"));
    }
);

app.use(express.static(path.join(__dirname,"public")));
const login=(req,res,next)=>req.session.user?next():res.status(401).json({success:false,message:"Please sign in first."});
app.get("/api/health",(req,res)=>res.json({success:true,message:"Grand Escape Kenya API is running"}));
app.get("/api/listings",(req,res)=>{try{let q="SELECT id,title,category,county,town,description,price_per_night,currency,cover_image FROM listings WHERE status='published'",a=[];if(req.query.category){q+=" AND category=?";a.push(String(req.query.category))}if(req.query.location){q+=" AND (town LIKE ? OR county LIKE ?)";let v="%"+String(req.query.location)+"%";a.push(v,v)}if(req.query.search){q+=" AND (title LIKE ? OR description LIKE ?)";let v="%"+String(req.query.search)+"%";a.push(v,v)}q+=" ORDER BY created_at DESC LIMIT 100";res.json({success:true,listings:db.prepare(q).all(...a)})}catch(e){console.error(e);res.status(500).json({success:false,message:"Could not load listings"})}});
app.post("/api/register",async(req,res)=>{let {fullName,email,phone,password}=req.body||{};if(!fullName||!email||!password||String(password).length<10)return res.status(400).json({success:false,message:"Name, email and password of at least 10 characters required"});try{let hash=await bcrypt.hash(String(password),12),r=db.prepare("INSERT INTO users(full_name,email,phone,password_hash) VALUES(?,?,?,?)").run(String(fullName).trim(),String(email).trim().toLowerCase(),phone||null,hash);req.session.user={id:r.lastInsertRowid,fullName,role:"guest"};res.status(201).json({success:true,user:req.session.user})}catch(e){res.status(String(e.message).includes("UNIQUE")?409:500).json({success:false,message:String(e.message).includes("UNIQUE")?"Email already registered":"Registration failed"})}});
app.post("/api/login",async(req,res)=>{let {email,password}=req.body||{},u=db.prepare("SELECT id,full_name,password_hash,role FROM users WHERE email=?").get(String(email||"").toLowerCase());if(!u||!(await bcrypt.compare(String(password||""),u.password_hash)))return res.status(401).json({success:false,message:"Invalid email or password"});req.session.user={id:u.id,fullName:u.full_name,role:u.role};res.json({success:true,user:req.session.user})});
app.post("/api/logout",login,(req,res)=>req.session.destroy(()=>res.json({success:true})));
app.get("/api/me",(req,res)=>res.json({success:true,user:req.session.user||null}));
app.get("/api/partner/pricing",(req,res)=>res.json({success:true,registrationFeeKES:3000,monthlySubscriptionKES:1000,bookingCommissionPercent:0}));
app.post("/api/bookings",login,(req,res)=>{let {listingId,checkIn,checkOut,guests}=req.body||{},a=new Date(checkIn),b=new Date(checkOut);if(!listingId||!checkIn||!checkOut||!Number.isInteger(Number(guests))||Number(guests)<1||!Number.isFinite(a.getTime())||!Number.isFinite(b.getTime())||b<=a)return res.status(400).json({success:false,message:"Valid booking details required"});let l=db.prepare("SELECT id,price_per_night,currency FROM listings WHERE id=? AND status='published'").get(Number(listingId));if(!l)return res.status(404).json({success:false,message:"Listing not found"});let total=Math.ceil((b-a)/86400000)*l.price_per_night,r=db.prepare("INSERT INTO bookings(guest_id,listing_id,check_in,check_out,guests,total_amount,currency) VALUES(?,?,?,?,?,?,?)").run(req.session.user.id,l.id,checkIn,checkOut,Number(guests),total,l.currency);res.status(201).json({success:true,bookingId:r.lastInsertRowid,total,currency:l.currency,status:"pending"})});
app.get("/api/listings/:id",(req,res)=>{let l=db.prepare("SELECT * FROM listings WHERE id=? AND status='published'").get(Number(req.params.id));if(!l)return res.status(404).json({success:false,message:"Listing not found"});res.json({success:true,listing:l})});
app.use("/api",(req,res)=>res.status(404).json({success:false,message:"API endpoint not found"}));
app.listen(PORT,()=>console.log(`Grand Escape Kenya running at http://localhost:${PORT}`));

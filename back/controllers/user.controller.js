//fake controller for user authentication

let controller = {
    auth: (req, res) => {
        console.log("BODY RECU :", req.body);
        const { user, pwd } = req.body;

        if (!user || !pwd) {
            return res.status(400).json({ message: "Missing credentials" });
        }

        if (user === "admin" && pwd === "password") {
            return res.status(200).json({ message: "Authorized" });
        }

        return res.status(403).json({ message: "Forbidden" });
    },
    signup: (req, res) => {
        
    }
};

module.exports = controller;

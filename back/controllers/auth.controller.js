const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// CHANGE THE KEY TO ENV VARIABLE
const JWT_SECRET = process.env.JWT_SECRET || "SUPER_SECRET_KEY";

module.exports = {

  // REGISTRATION
  register: async (req, res) => {
    try {
      const { firstname, lastname, username, email, password, classLevel } = req.body;

      // Check if email exists
      const userExists = await User.findOne({ email });
      if (userExists) return res.status(400).json({ message: "Email déjà utilisé" });

      // password hashing
      const hashedPwd = await bcrypt.hash(password, 10);

      // user creation
      const user = await User.create({
        firstname,
        lastname,
        username,
        email,
        password: hashedPwd,
        classLevel,
      });

      return res.status(201).json({ message: "Utilisateur créé", userId: user._id });

    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  },

  // LOGIN
  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      // user existence
      const user = await User.findOne({ email });
      if (!user) return res.status(404).json({ message: "Utilisateur non trouvé" });

      // passeword verification
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(401).json({ message: "Mot de passe incorrect" });

      // token creation
      const token = jwt.sign(
        { userId: user._id },
        JWT_SECRET,
        { expiresIn: "7d" }
      );

      return res.status(200).json({
        message: "Connexion réussie",
        token,
        user: {
          id: user._id,
          firstname: user.firstname,
          lastname: user.lastname,
          username: user.username,
          classLevel: user.classLevel
        }
      });

    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  },

  //get user info without password
  profile: async (req, res) => {
    try{
        const user= await User.findById(req.userId).select("-password");
        if(!user) return res.status(404).json({message: "Utilisateur non trouvé"});

        return res.status(200).json({user});
    } catch (error) {
        console.log(error);
        return res.status(500).json({message: "Erreur serveur"});
    }
}

};

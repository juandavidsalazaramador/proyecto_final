const Crop = require('../models/Crop.model.js');

// Obtener todos los cultivos
const getCrops = async (req, res) => {
    try {
        const crops = await Crop.find();
        res.status(200).json(crops);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Crear un nuevo cultivo
const createCrop = async (req, res) => {
    try {
        const newCrop = new Crop(req.body);
        const savedCrop = await newCrop.save();
        res.status(201).json(savedCrop);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

module.exports = {
    getCrops,
    createCrop
};
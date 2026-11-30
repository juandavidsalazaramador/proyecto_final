const mongoose = require('mongoose');
const Crop = require('../models/Crop.model.js');

const ESTADOS_VALIDOS = ['Activo', 'En Crecimiento', 'Cosechado'];
const CAMPOS_PERMITIDOS = ['name', 'type', 'area', 'status'];

// ---------- Utilidades ----------

// Toma solo los campos permitidos del body (evita que se envíen _id, createdAt, etc.)
const pickCampos = (body = {}) => {
    const data = {};
    for (const campo of CAMPOS_PERMITIDOS) {
        if (body[campo] !== undefined) data[campo] = body[campo];
    }
    if (typeof data.name === 'string') data.name = data.name.trim();
    if (typeof data.type === 'string') data.type = data.type.trim();
    if (data.area !== undefined && data.area !== '') data.area = Number(data.area);
    return data;
};

// Valida los datos. Si "parcial" es true (PUT/PATCH) solo valida los campos enviados.
const validarCultivo = (data, parcial = false) => {
    const errores = [];

    if (!parcial || data.name !== undefined) {
        if (typeof data.name !== 'string' || data.name.length === 0) {
            errores.push('El nombre (name) es obligatorio.');
        }
    }
    if (!parcial || data.type !== undefined) {
        if (typeof data.type !== 'string' || data.type.length === 0) {
            errores.push('El tipo de cultivo (type) es obligatorio.');
        }
    }
    if (!parcial || data.area !== undefined) {
        if (typeof data.area !== 'number' || Number.isNaN(data.area) || data.area <= 0) {
            errores.push('El área (area) debe ser un número mayor que 0.');
        }
    }
    if (data.status !== undefined && !ESTADOS_VALIDOS.includes(data.status)) {
        errores.push(`El estado (status) debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.`);
    }

    return errores;
};

const idValido = (id) => mongoose.Types.ObjectId.isValid(id);

// Manejo centralizado de errores de Mongoose / servidor
const manejarError = (res, error, mensaje) => {
    if (error.name === 'ValidationError') {
        const errores = Object.values(error.errors).map((e) => e.message);
        return res.status(400).json({ message: 'Datos inválidos', errors: errores });
    }
    if (error.name === 'CastError') {
        return res.status(400).json({ message: 'Identificador de cultivo inválido' });
    }
    console.error(mensaje, error);
    return res.status(500).json({ message: mensaje });
};

// ---------- Controladores ----------

// GET /api/crops
// Filtros opcionales: ?status=Activo&type=Maíz&search=lote
const getCrops = async (req, res) => {
    try {
        const { status, type, search } = req.query;
        const filtro = {};

        if (status) {
            if (!ESTADOS_VALIDOS.includes(status)) {
                return res.status(400).json({
                    message: `El estado debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.`
                });
            }
            filtro.status = status;
        }
        if (type) filtro.type = type;
        if (search) {
            // Escapa caracteres especiales para que la búsqueda sea literal
            const texto = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filtro.name = { $regex: texto, $options: 'i' };
        }

        const crops = await Crop.find(filtro).sort({ createdAt: -1 });
        return res.status(200).json(crops);
    } catch (error) {
        return manejarError(res, error, 'Error al obtener los cultivos');
    }
};

// GET /api/crops/:id
const getCropById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!idValido(id)) {
            return res.status(400).json({ message: 'Identificador de cultivo inválido' });
        }

        const crop = await Crop.findById(id);
        if (!crop) {
            return res.status(404).json({ message: 'Cultivo no encontrado' });
        }
        return res.status(200).json(crop);
    } catch (error) {
        return manejarError(res, error, 'Error al obtener el cultivo');
    }
};

// POST /api/crops
// Body: { name, type, area, status? }
const createCrop = async (req, res) => {
    try {
        const data = pickCampos(req.body);
        const errores = validarCultivo(data);
        if (errores.length > 0) {
            return res.status(400).json({ message: 'Datos inválidos', errors: errores });
        }

        const crop = await Crop.create(data);
        return res.status(201).json(crop);
    } catch (error) {
        return manejarError(res, error, 'Error al crear el cultivo');
    }
};

// PUT /api/crops/:id
// Body: cualquiera de { name, type, area, status }
const updateCrop = async (req, res) => {
    try {
        const { id } = req.params;
        if (!idValido(id)) {
            return res.status(400).json({ message: 'Identificador de cultivo inválido' });
        }

        const data = pickCampos(req.body);
        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                message: `Envía al menos un campo para actualizar: ${CAMPOS_PERMITIDOS.join(', ')}.`
            });
        }

        const errores = validarCultivo(data, true);
        if (errores.length > 0) {
            return res.status(400).json({ message: 'Datos inválidos', errors: errores });
        }

        const crop = await Crop.findByIdAndUpdate(id, data, {
            new: true,
            runValidators: true
        });
        if (!crop) {
            return res.status(404).json({ message: 'Cultivo no encontrado' });
        }
        return res.status(200).json(crop);
    } catch (error) {
        return manejarError(res, error, 'Error al actualizar el cultivo');
    }
};

// DELETE /api/crops/:id
const deleteCrop = async (req, res) => {
    try {
        const { id } = req.params;
        if (!idValido(id)) {
            return res.status(400).json({ message: 'Identificador de cultivo inválido' });
        }

        const crop = await Crop.findByIdAndDelete(id);
        if (!crop) {
            return res.status(404).json({ message: 'Cultivo no encontrado' });
        }
        return res.status(200).json({ message: 'Cultivo eliminado correctamente', crop });
    } catch (error) {
        return manejarError(res, error, 'Error al eliminar el cultivo');
    }
};

module.exports = {
    getCrops,
    getCropById,
    createCrop,
    updateCrop,
    deleteCrop
};

import db from "../config/db.js";
import { getBaseUrl } from "../config/getBaseUrl.js";
import { getISTDateTime } from "../helpers/dateTimeFormat.js";
import { handleServerError } from "../helpers/handleWithErrors.js";
import { deleteUploadedFile } from "../helpers/uploadingFolders.js";
import Accreditation from "../modelSchemas/Accreditation.js";
import Bulletin from "../modelSchemas/bulletins.js";
import SuccessStudent from "../modelSchemas/SuccessStudent.js";
import { getLatestServices, getServiceById, insertService, removeServiceById } from "../services/servicesModel.js";
import { Op } from 'sequelize';
const MAX_LENGTH = 1500;

export const fetchLatestServices = async (req, res) => {
  try {
    const services = await getLatestServices();

    return res.status(200).json({
      success: true,
      message: "Latest services fetched successfully",
      data: services
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};


export const fetchServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    const service = await getServiceById(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service details fetched successfully",
      data: service
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};


export const addNewService = async (req, res) => {
  try {
    const { title, service_description, our_offering } = req.body;

    if (!title || !service_description || !our_offering) {
      return res.status(400).json({
        success: false,
        message: "Title, description, and offerings are required"
      });
    }


    const folder = 'services';
    let image = null;

    const uploadedImage = req.file;
    // console.log(uploadedImage);

    if (!uploadedImage) {
      return res.status(400).json({
        success: false,
        message: "Image is required. Please upload a file with field name 'image'."
      });
    }
    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      image = `${baseUrl}/uploads/${folder}/${uploadedImage.filename}`;
    }

    const row = await insertService(title, service_description, our_offering, image);
    return res.status(201).json({
      success: true,
      message: "New service added successfully",
      serviceId: row?.insertId
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};


export const deleteServiceById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, message: "Service ID is required" });
    }

    const result = await removeServiceById(id);

    if (!result || result.affectedRows === 0) {
    return res.status(404).json({
        success: false,
        error: "Service not found or already deleted",
    });
    }

    return res.status(200).json({ 
        success: true, 
        message: "Service deleted successfully" 
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};


export const updateServiceById = async (req, res) => {
  try {
    const serviceId = req.params.id;

    let {
      title,
      service_description,
      our_offering,
      image
    } = req.body;

    const uploadedImage = req.file;
    if (uploadedImage) {
      const folder = 'services';
      const baseUrl = getBaseUrl(req);
      image = `${baseUrl}/uploads/${folder}/${uploadedImage.filename}`;
    }

    const now = getISTDateTime();

    // ✅ Check if service exists
    const [existing] = await db.query(
      `SELECT id FROM our_services WHERE id = ? LIMIT 1`,
      [serviceId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found"
      });
    }

    // ✅ Update the service
    await db.query(
      `UPDATE our_services SET 
        title = ?, 
        service_description = ?, 
        our_offering = ?, 
        image = ?, 
        updated_at = ?
       WHERE id = ?`,
      [
        title,
        service_description,
        JSON.stringify(our_offering),
        image,
        now,
        serviceId
      ]
    );
    // console.log("Uploaded file:", req.file);
    const oldImageUrl = existing[0].image;
    // if (uploadedImage && oldImageUrl) {
    //   deleteUploadedFile(oldImageUrl, folder);
    // }


    return res.status(200).json({
      success: true,
      message: "Service details updated successfully"
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};




// Add new accreditation
export const addAccreditation = async (req, res) => {
  try {
    const { content } = req.body;
    const folder = 'services';

    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Content is required',
      });
    }

    if (content.length > MAX_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Content exceeds the maximum allowed length of ${MAX_LENGTH} characters.`,
      });
    }
    const uploadedImage = req.file;

    if (!uploadedImage) {
      return res.status(400).json({
        success: false,
        message: "Image is required. Please upload a file with field name 'image'."
      });
    }

    const image = `${getBaseUrl(req)}/uploads/${folder}/${uploadedImage.filename}`;

    const newAccreditation = await Accreditation.create({ image, content });

    return res.status(201).json({
      success: true,
      message: 'Accreditation created successfully',
      data: newAccreditation,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};


// Get all accreditations (paginated)
export const getAllAccreditations = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows } = await Accreditation.findAndCountAll({
      order: [['id', 'DESC']],
      offset,
      limit,
    });

    const totalPages = Math.ceil(count / limit);

    return res.status(200).json({
      success: true,
      message: "Accreditations fetched successfully.",
      data: rows,
      settings: {
        count: count,
        page: page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      },
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

// Get single accreditation
export const getAccreditationById = async (req, res) => {
  try {
    const { id } = req.params;

    const accreditation = await Accreditation.findByPk(id);

    if (!accreditation) {
      return res.status(404).json({
        success: false,
        message: 'Accreditation not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: accreditation,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

// Update accreditation
export const updateAccreditation = async (req, res) => {
  try {
    const { id, content } = req.body;
    const folder = 'services';

    const accreditation = await Accreditation.findByPk(id);

    if (!accreditation) {
      return res.status(404).json({
        success: false,
        message: 'Accreditation not found',
      });
    }

    if (content.length > MAX_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Content exceeds the maximum allowed length of ${MAX_LENGTH} characters.`,
      });
    }

    if (req.file) {
      const image = `${getBaseUrl(req)}/uploads/${folder}/${req.file.filename}`;
      accreditation.image = image;
    }

    if (content) accreditation.content = content;

    await accreditation.save();

    return res.status(200).json({
      success: true,
      message: 'Accreditation updated successfully',
      data: accreditation,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

// Delete accreditation
export const deleteAccreditation = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await Accreditation.destroy({ where: { id } });

    if (result === 0) {
      return res.status(404).json({
        success: false,
        message: 'Accreditation not found or already deleted',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Accreditation deleted successfully',
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};







export const getAllBulletinsPoints = async (req, res) => {
  try {
    const bulletins = await Bulletin.findAll({
      order: [["created_at", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Bulletins fetched successfully",
      data: bulletins,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

/**
 * @desc Create a new bulletin
 * @route POST /api/bulletins
 */
export const createBulletinsPoints = async (req, res) => {
  try {
    const { content, link } = req.body;
    // console.log("body", req.body)
    if (!content || content.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Content is required",
      });
    }

    const newBulletin = await Bulletin.create({ content: content.trim(), link: link });

    return res.status(201).json({
      success: true,
      message: "Bulletin created successfully",
      data: newBulletin,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

/**
 * @desc Delete a bulletin by ID
 * @route DELETE /api/bulletins/:id
 */
export const deleteBulletinsPoints = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({
        success: false,
        message: "Valid bulletin ID is required",
      });
    }

    const result = await Bulletin.destroy({ where: { id } });

    if (result === 0) {
      return res.status(404).json({
        success: false,
        message: "Bulletin not found or already deleted",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Bulletin deleted successfully",
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};




//                Success Students
/**
 * @desc Get all Success Students with pagination
 * @route GET /api/success-students
 * @query page, limit, search
 */
export const getAllSuccessStudents = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || "";

    const whereClause = search
      ? {
          [Op.or]: [
            { name: { [Op.like]: `%${search}%` } },
            { position_at: { [Op.like]: `%${search}%` } },
            { role: { [Op.like]: `%${search}%` } },
          ],
        }
      : {};

    const { count, rows } = await SuccessStudent.findAndCountAll({
      where: whereClause,
      order: [["created_at", "DESC"]],
      limit,
      offset,
    });

    const totalPages = Math.ceil(count / limit);

    return res.status(200).json({
      success: true,
      message: "Success students fetched successfully",
      data: rows,
      settings: {
        count,
        page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1,
      },
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

/**
 * @desc Get single Success Student
 * @route GET /api/success-students/:id
 */
export const getSingleSuccessStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({
        success: false,
        message: "Valid ID is required",
      });
    }

    const student = await SuccessStudent.findByPk(id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Success student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Success student fetched successfully",
      data: student,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

/**
 * @desc Create Success Student
 * @route POST /api/success-students
 */
export const createSuccessStudent = async (req, res) => {
  try {
    const { name, position_at, role } = req.body;

    // Validate text fields
    if (!name || !position_at || !role) {
      return res.status(400).json({
        success: false,
        message: "All fields (name, position_at, role, image) are required",
      });
    }

    // Handle uploaded image
    let image = "";
    const uploadedImage = req.file;
    if (uploadedImage) {
      const folder = "images"; // your requested folder name
      const baseUrl = getBaseUrl(req);
      image = `${baseUrl}/uploads/${folder}/${uploadedImage.filename}`;
    } else {
      return res.status(400).json({
        success: false,
        message: "Image is required",
      });
    }

    // Create student
    const newStudent = await SuccessStudent.create({
      name: name.trim(),
      image,
      position_at: position_at.trim(),
      role: role.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Success student created successfully",
      data: newStudent,
    });
  } catch (error) {
    return  handleServerError(res, error);
  }
};

/**
 * @desc Update Success Student
 * @route PUT /api/success-students/:id
 */
export const updateSuccessStudent = async (req, res) => {
  try {
    const { name, position_at, role, id } = req.body;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({
        success: false,
        message: "Valid ID is required",
      });
    }

    const student = await SuccessStudent.findByPk(id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Success student not found",
      });
    }

    let image = student.image; // default to old image

    const uploadedImage = req.file;
    if (uploadedImage) {
      const folder = "images";
      const baseUrl = getBaseUrl(req);

      // Delete old image if it exists
      if (student.image) {
        deleteUploadedFile(student.image, folder);
      }

      // Set new image URL
      image = `${baseUrl}/uploads/${folder}/${uploadedImage.filename}`;
    }

    await student.update({
      name: name?.trim() || student.name,
      image,
      position_at: position_at?.trim() || student.position_at,
      role: role?.trim() || student.role,
    });

    return res.status(200).json({
      success: true,
      message: "Success student updated successfully",
      data: student,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

/**
 * @desc Delete Success Student
 * @route DELETE /api/success-students/:id
 */
export const deleteSuccessStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({
        success: false,
        message: "Valid ID is required",
      });
    }

    const deletedCount = await SuccessStudent.destroy({ where: { id } });

    if (deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Success student not found or already deleted",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Success student deleted successfully",
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};
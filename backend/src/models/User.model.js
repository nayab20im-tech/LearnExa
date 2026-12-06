const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },

    role: {
      type: String,
      enum: ['Admin', 'Teacher', 'Student'],
      required: [true, 'Role is required'],
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    isGuest: {
      type: Boolean,
      default: false,
      index: true,
    },

    guestQuizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      default: null,
    },

    guestSessionExpiresAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ['Active', 'Suspended'],
      default: 'Active',
    },

    rollNo: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },

    department: {
      type: String,
      trim: true,
    },

    assignedModules: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
      },
    ],

    profileImage: {
      type: String,
      default: null,
    },

    avatar: {
      customized: {
        type: Boolean,
        default: false,
      },
      background: {
        type: String,
        enum: ['lagoon', 'sunrise', 'sky', 'mint', 'berry', 'midnight'],
        default: 'lagoon',
      },
      skinTone: {
        type: String,
        enum: ['porcelain', 'peach', 'golden', 'caramel', 'cocoa', 'deep'],
        default: 'golden',
      },
      hairStyle: {
        type: String,
        enum: ['short', 'waves', 'curly', 'bun', 'hijab'],
        default: 'waves',
      },
      hairColor: {
        type: String,
        enum: ['espresso', 'chocolate', 'auburn', 'black', 'honey', 'teal'],
        default: 'espresso',
      },
      outfit: {
        type: String,
        enum: ['hoodie', 'sweater', 'jacket', 'uniform'],
        default: 'hoodie',
      },
      outfitColor: {
        type: String,
        enum: ['teal', 'orange', 'blue', 'coral', 'navy', 'mint'],
        default: 'teal',
      },
      accessory: {
        type: String,
        enum: ['none', 'glasses', 'round-glasses', 'cap', 'headphones'],
        default: 'none',
      },
      expression: {
        type: String,
        enum: ['smile', 'happy', 'calm'],
        default: 'smile',
      },
    },

    lastLogin: {
      type: Date,
      default: null,
    },

    notificationCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Remove password from response
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

// Additional indexes
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });
userSchema.index(
  { guestSessionExpiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { isGuest: true } }
);

module.exports = mongoose.model('User', userSchema);
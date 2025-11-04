import React, { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import $ from 'jquery';
import 'datatables.net-dt/js/dataTables.dataTables.js';

const CategoryLayer = () => {
    const [categories, setCategories] = useState([]);
    const [parentCategories, setParentCategories] = useState([]);
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [dataTable, setDataTable] = useState(null);
    
    const [formData, setFormData] = useState({
        name: '',
        parentId: '',
        icon: '',
        image: '',
        sortOrder: 1,
        isFeatured: false,
        status: true,
        metaTitle: '',
        metaDescription: ''
    });

    // API Configuration - Update with your actual API base URL
    const API_BASE_URL = 'http://localhost:5000/api/categories';
    const AUTH_TOKEN = localStorage.getItem('authToken'); // Get auth token from localStorage

    // Fetch all categories
    const fetchCategories = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/get-category`, {
                headers: {
                    'Authorization': `Bearer ${AUTH_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await response.json();
            
            // Flatten the nested structure for table display
            const flattenCategories = (cats, level = 0) => {
                let result = [];
                cats.forEach(cat => {
                    result.push({ ...cat, displayLevel: level });
                    if (cat.children && cat.children.length > 0) {
                        result = result.concat(flattenCategories(cat.children, level + 1));
                    }
                });
                return result;
            };
            
            const flatCategories = flattenCategories(data.categories);
            setCategories(flatCategories);
            
            // Set parent categories (for dropdown)
            setParentCategories(data.categories);
        } catch (error) {
            console.error('Error fetching categories:', error);
            alert('Failed to fetch categories. Please check your authentication.');
        }
    };

    // Initialize DataTable
    useEffect(() => {
        fetchCategories();
    }, []);

    useEffect(() => {
        if (categories.length > 0) {
            if (dataTable) {
                dataTable.destroy();
            }
            
            const table = $('#categoryTable').DataTable({
                pageLength: 10,
                order: [[1, 'asc']],
                destroy: true
            });
            
            setDataTable(table);
        }
        
        return () => {
            if (dataTable) {
                dataTable.destroy();
            }
        };
    }, [categories]);

    // Handle form input changes
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    // Create or Update Category
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            let url = `${API_BASE_URL}/create-category`;
            let method = 'POST';

            if (isEditing) {
                url = `${API_BASE_URL}/update-category/${editingId}`;
                method = 'PUT';
            } else if (formData.parentId) {
                url = `${API_BASE_URL}/create-category/${formData.parentId}`;
            }

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Authorization': `Bearer ${AUTH_TOKEN}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok) {
                alert(isEditing ? 'Category updated successfully!' : 'Category created successfully!');
                resetForm();
                await fetchCategories();
            } else {
                alert(data.message || 'Operation failed');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Edit Category
    const handleEdit = (category) => {
        setIsEditing(true);
        setEditingId(category._id);
        setFormData({
            name: category.name,
            parentId: category.parentId || '',
            image: category.image || '',
            sortOrder: category.sortOrder || 1,
            isFeatured: category.isFeatured || false,
            status: category.status,
            metaTitle: category.metaTitle || '',
            metaDescription: category.metaDescription || ''
        });
        
        // Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Delete Category
    const handleDelete = async (categoryId) => {
        if (!window.confirm('Are you sure you want to delete this category and all its subcategories?')) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/delete-category/${categoryId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${AUTH_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (response.ok) {
                alert('Category deleted successfully!');
                await fetchCategories();
            } else {
                alert(data.message || 'Delete failed');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Failed to delete category');
        }
    };

    // Reset Form
    const resetForm = () => {
        setFormData({
            name: '',
            parentId: '',
          
            image: '',
            sortOrder: 1,
            isFeatured: false,
            status: true,
            metaTitle: '',
            metaDescription: ''
        });
        setIsEditing(false);
        setEditingId(null);
    };

    // Recursive function to build parent category options
    const renderParentOptions = (cats, level = 0) => {
        let options = [];
        cats.forEach(cat => {
            const prefix = '—'.repeat(level);
            options.push(
                <option key={cat._id} value={cat._id}>
                    {prefix} {cat.name}
                </option>
            );
            if (cat.children && cat.children.length > 0) {
                options = options.concat(renderParentOptions(cat.children, level + 1));
            }
        });
        return options;
    };

    return (
        <div className="row">
            {/* Left Side - Form */}
            <div className="col-lg-4">
                <div className="card">
                    <div className="card-header">
                        <h6 className="card-title mb-0">
                            {isEditing ? 'Edit Category' : 'Create New Category'}
                        </h6>
                    </div>
                    <div className="card-body">
                        <div className="row gy-3">
                            {/* Category Name */}
                            <div className="col-12">
                                <label className="form-label">Category Name *</label>
                                <input
                                    type="text"
                                    name="name"
                                    className="form-control"
                                    placeholder="Enter category name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            {/* Parent Category */}
                            <div className="col-12">
                                <label className="form-label">Parent Category</label>
                                <select
                                    name="parentId"
                                    className="form-select"
                                    value={formData.parentId}
                                    onChange={handleInputChange}
                                >
                                    <option value="">None (Main Category)</option>
                                    {renderParentOptions(parentCategories)}
                                </select>
                            </div>

                            {/* Image URL */}
                            <div className="col-12">
                                <label className="form-label">Image URL</label>
                                <input
                                    type="text"
                                    name="image"
                                    className="form-control"
                                    placeholder="https://example.com/image.jpg"
                                    value={formData.image}
                                    onChange={handleInputChange}
                                />
                            </div>

                            {/* Sort Order */}
                            <div className="col-12">
                                <label className="form-label">Sort Order</label>
                                <input
                                    type="number"
                                    name="sortOrder"
                                    className="form-control"
                                    value={formData.sortOrder}
                                    onChange={handleInputChange}
                                    min="1"
                                />
                            </div>

                            {/* Status */}
                            <div className="col-12">
                                <div className="form-check form-switch">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="status"
                                        id="statusCheck"
                                        checked={formData.status}
                                        onChange={handleInputChange}
                                    />
                                    <label className="form-check-label" htmlFor="statusCheck">
                                        Active Status
                                    </label>
                                </div>
                            </div>

                            {/* Is Featured */}
                            <div className="col-12">
                                <div className="form-check form-switch">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="isFeatured"
                                        id="featuredCheck"
                                        checked={formData.isFeatured}
                                        onChange={handleInputChange}
                                    />
                                    <label className="form-check-label" htmlFor="featuredCheck">
                                        Featured on Home
                                    </label>
                                </div>
                            </div>

                            {/* Meta Title */}
                            <div className="col-12">
                                <label className="form-label">Meta Title</label>
                                <input
                                    type="text"
                                    name="metaTitle"
                                    className="form-control"
                                    placeholder="SEO meta title"
                                    value={formData.metaTitle}
                                    onChange={handleInputChange}
                                />
                            </div>

                            {/* Meta Description */}
                            <div className="col-12">
                                <label className="form-label">Meta Description</label>
                                <textarea
                                    name="metaDescription"
                                    className="form-control"
                                    rows="3"
                                    placeholder="SEO meta description"
                                    value={formData.metaDescription}
                                    onChange={handleInputChange}
                                />
                            </div>

                            {/* Submit Buttons */}
                            <div className="col-12">
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    className="btn btn-primary w-100"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            <Icon icon={isEditing ? "lucide:edit" : "lucide:plus"} className="me-2" />
                                            {isEditing ? 'Update Category' : 'Create Category'}
                                        </>
                                    )}
                                </button>
                                {isEditing && (
                                    <button
                                        type="button"
                                        className="btn btn-secondary w-100 mt-2"
                                        onClick={resetForm}
                                    >
                                        <Icon icon="lucide:x" className="me-2" />
                                        Cancel Edit
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Side - Table */}
            <div className="col-lg-8">
                <div className="card">
                    <div className="card-header d-flex justify-content-between align-items-center">
                        <h5 className="card-title mb-0">All Categories</h5>
                        <button
                            className="btn btn-sm btn-primary"
                            onClick={fetchCategories}
                        >
                            <Icon icon="lucide:refresh-cw" className="me-1" /> 
                            Refresh
                        </button>
                    </div>
                    <div className="card-body">
                        <div className="table-responsive">
                            <table
                                className="table bordered-table mb-0"
                                id="categoryTable"
                            >
                                <thead>
                                    <tr>
                                        <th>S.No</th>
                                        <th>Name</th>
                                        <th>Level</th>
                                        <th>Sort Order</th>
                                        <th>Status</th>
                                        <th>Featured</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map((category, index) => (
                                        <tr key={category._id}>
                                            <td>{index + 1}</td>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    {category.icon && (
                                                        <Icon 
                                                            icon={category.icon.startsWith('http') ? 'lucide:image' : category.icon} 
                                                            className="me-2" 
                                                            width="20"
                                                        />
                                                    )}
                                                    <span style={{ marginLeft: `${category.displayLevel * 20}px` }}>
                                                        {category.displayLevel > 0 && '└─ '}
                                                        {category.name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="badge bg-info-focus text-info-main">
                                                    Level {category.level}
                                                </span>
                                            </td>
                                            <td>{category.sortOrder}</td>
                                            <td>
                                                <span className={`badge ${category.status ? 'bg-success-focus text-success-main' : 'bg-danger-focus text-danger-main'}`}>
                                                    {category.status ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td>
                                                {category.isFeatured ? (
                                                    <Icon icon="lucide:star" className="text-warning" width="20" />
                                                ) : (
                                                    <Icon icon="lucide:star" className="text-muted" width="20" />
                                                )}
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => handleEdit(category)}
                                                    className="w-32-px h-32-px me-2 bg-success-focus text-success-main rounded-circle d-inline-flex align-items-center justify-content-center border-0"
                                                    title="Edit"
                                                >
                                                    <Icon icon="lucide:edit" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(category._id)}
                                                    className="w-32-px h-32-px bg-danger-focus text-danger-main rounded-circle d-inline-flex align-items-center justify-content-center border-0"
                                                    title="Delete"
                                                >
                                                    <Icon icon="mingcute:delete-2-line" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CategoryLayer;
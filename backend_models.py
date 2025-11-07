import uuid
from django.db import models
from django.contrib.postgres.fields import ArrayField
from django.contrib.auth import get_user_model

User = get_user_model()


class FileUpload(models.Model):
    """Simple file upload model to store uploaded files and return URLs."""
    file = models.FileField(upload_to='uploads/%Y/%m/%d/')
    uploaded_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"File {self.pk} - {self.file.name}"

    def url(self):
        try:
            return self.file.url
        except Exception:
            return None


class Department(models.Model):
    name = models.CharField(max_length=200)
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL)
    manager = models.ForeignKey('Employee', null=True, blank=True, on_delete=models.SET_NULL, related_name='manages')
    service_categories = models.JSONField(default=list, blank=True)
    avg_resolution_time_targets = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return self.name


class Employee(models.Model):
    ROLE_CHOICES = (('admin', 'Admin'), ('manager', 'Manager'), ('worker', 'Worker'))

    name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=50, blank=True)
    department = models.ForeignKey(Department, null=True, blank=True, on_delete=models.SET_NULL)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='worker')
    geographic_area = models.CharField(max_length=200, blank=True)
    service_categories = models.JSONField(default=list, blank=True)
    active = models.BooleanField(default=True)
    hire_date = models.DateField(null=True, blank=True)
    performance_metrics = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return f"{self.name} ({self.role})"


class Citizen(models.Model):
    ACCOUNT_STATUS = (('guest', 'Guest'), ('registered', 'Registered'))

    user = models.OneToOneField(User, null=True, blank=True, on_delete=models.SET_NULL)
    name = models.CharField(max_length=200, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    address = models.TextField(blank=True)
    account_status = models.CharField(max_length=20, choices=ACCOUNT_STATUS, default='guest')
    notification_preferences = models.JSONField(default=dict, blank=True)
    bookmarks = models.ManyToManyField('Request', blank=True, related_name='bookmarked_by')

    def __str__(self):
        return self.name or self.email or str(self.pk)


class GeographicArea(models.Model):
    name = models.CharField(max_length=200)
    area_geojson = models.JSONField(default=dict)
    demographic_overlays = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return self.name


class Request(models.Model):
    STATUS_CHOICES = (
        ('submitted', 'Submitted'),
        ('assigned', 'Assigned'),
        ('in_progress', 'In Progress'),
        ('need_info', 'Need Info'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    submission_ts = models.DateTimeField(auto_now_add=True)
    last_updated = models.DateTimeField(auto_now=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='submitted')
    category = models.CharField(max_length=200, blank=True)
    sub_category = models.CharField(max_length=200, blank=True)
    description_original = models.TextField(blank=True)
    description_processed = models.TextField(blank=True)
    location_lat = models.FloatField(null=True, blank=True)
    location_lng = models.FloatField(null=True, blank=True)
    location_address = models.TextField(blank=True)
    photos = models.JSONField(default=list, blank=True)
    priority_score = models.IntegerField(default=0)
    department = models.ForeignKey(Department, null=True, blank=True, on_delete=models.SET_NULL)
    assigned_employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL)
    estimated_completion_date = models.DateField(null=True, blank=True)
    actual_completion_date = models.DateTimeField(null=True, blank=True)
    citizen = models.ForeignKey(Citizen, null=True, blank=True, on_delete=models.SET_NULL)
    citizen_satisfaction_rating = models.IntegerField(null=True, blank=True)
    resolution_notes = models.TextField(blank=True)
    status_change_history = models.JSONField(default=list, blank=True)

    def __str__(self):
        return str(self.id)


class Notification(models.Model):
    request = models.ForeignKey(Request, null=True, blank=True, on_delete=models.CASCADE)
    type = models.CharField(max_length=100)
    recipients = models.JSONField(default=list)
    channels = models.JSONField(default=list)
    payload = models.JSONField(default=dict, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Notification {self.pk} for {self.request}"



class WorkOrder(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('scheduled', 'Scheduled'),
        ('in_progress', 'In Progress'),
        ('on_hold', 'On Hold'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    request = models.ForeignKey(Request, on_delete=models.CASCADE, related_name='work_orders')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    description = models.TextField(blank=True)
    assigned_employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL, related_name='work_orders')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    estimated_start = models.DateTimeField(null=True, blank=True)
    estimated_end = models.DateTimeField(null=True, blank=True)
    actual_start = models.DateTimeField(null=True, blank=True)
    actual_end = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    attachments = models.ManyToManyField('FileUpload', blank=True, related_name='workorder_attachments')

    def __str__(self):
        return f"WorkOrder {self.id} for Request {self.request_id} - {self.status}"


class RequestHistory(models.Model):
    CHANGE_TYPES = (
        ('status_change', 'Status Change'),
        ('assignment', 'Assignment'),
        ('comment', 'Comment'),
        ('department_interaction', 'Department Interaction'),
        ('metadata_update', 'Metadata Update'),
        ('other', 'Other'),
    )

    id = models.BigAutoField(primary_key=True)
    request = models.ForeignKey(Request, on_delete=models.CASCADE, related_name='history')
    changed_at = models.DateTimeField(auto_now_add=True)
    change_type = models.CharField(max_length=50, choices=CHANGE_TYPES, default='other')
    actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    from_value = models.JSONField(null=True, blank=True)
    to_value = models.JSONField(null=True, blank=True)
    details = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return f"History {self.pk} for Request {self.request_id} @ {self.changed_at}"
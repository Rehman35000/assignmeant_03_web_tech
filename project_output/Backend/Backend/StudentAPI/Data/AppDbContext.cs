using Microsoft.EntityFrameworkCore;
using StudentAPI.Models;

namespace StudentAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Student> Students { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Seed sample data
            modelBuilder.Entity<Student>().HasData(
                new Student
                {
                    Id = 1,
                    FirstName = "Alice",
                    LastName = "Johnson",
                    Email = "alice.johnson@university.edu",
                    Course = "Computer Science",
                    Semester = 3,
                    GPA = 3.8,
                    EnrollmentDate = new DateTime(2023, 9, 1),
                    IsActive = true
                },
                new Student
                {
                    Id = 2,
                    FirstName = "Bob",
                    LastName = "Smith",
                    Email = "bob.smith@university.edu",
                    Course = "Mathematics",
                    Semester = 2,
                    GPA = 3.5,
                    EnrollmentDate = new DateTime(2024, 1, 15),
                    IsActive = true
                },
                new Student
                {
                    Id = 3,
                    FirstName = "Carol",
                    LastName = "Williams",
                    Email = "carol.williams@university.edu",
                    Course = "Physics",
                    Semester = 5,
                    GPA = 3.9,
                    EnrollmentDate = new DateTime(2022, 9, 1),
                    IsActive = true
                }
            );
        }
    }
}
